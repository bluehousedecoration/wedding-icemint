import type { Request, Response } from 'express'
import { invalidateAlbumListCache } from '../albumListCache'
import { albumPrefix, getMediaBucket, mimeOf, objectNameFromId } from '../gcsMedia'
import { thumbObjectName } from '../mediaUrls'
import {
  isSectionId,
  PREWEDDING,
  readAlbumIndex,
  remapCoverOnMove,
  sectionOfObject,
} from '../preweddingAlbums'
import { teamTokenMatches } from '../teamAccess'

const MAX_MOVE = 40

function readJson(req: Request): Record<string, unknown> {
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody
  if (rawBody?.length) {
    const parsed = JSON.parse(rawBody.toString('utf8')) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
  }
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>
  }
  return {}
}

export async function handleMove(req: Request, res: Response): Promise<void> {
  const bucket = getMediaBucket()
  if (!bucket) {
    res.status(503).json({ error: 'storage_not_configured' })
    return
  }

  let body: Record<string, unknown>
  try {
    body = readJson(req)
  } catch {
    res.status(400).json({ error: 'invalid_json' })
    return
  }

  const album = String(body.album ?? '')
  const token = String(body.token ?? '')
  const section = String(body.section ?? '')
  const fileIds = Array.isArray(body.fileIds) ? body.fileIds.map((id) => String(id)) : []
  if (album !== PREWEDDING || !teamTokenMatches(token)) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  if (!isSectionId(section)) {
    res.status(400).json({ error: 'invalid_section' })
    return
  }
  if (!fileIds.length || fileIds.length > MAX_MOVE) {
    res.status(400).json({ error: 'invalid_files' })
    return
  }

  const { albums } = await readAlbumIndex(bucket)
  if (!albums.some((item) => item.id === section)) {
    res.status(400).json({ error: 'invalid_section' })
    return
  }

  let moved = 0
  for (const fileId of fileIds) {
    const name = objectNameFromId(fileId)
    if (!name || sectionOfObject(name) == null || sectionOfObject(name) === section) continue
    const file = bucket.file(name)
    const [exists] = await file.exists()
    if (!exists || !mimeOf(file).startsWith('image/')) continue
    const base = name.split('/').pop() || 'photo.jpg'
    let dest = `${PREWEDDING}/${section}/${base}`
    const [taken] = await bucket.file(dest).exists()
    if (taken) dest = `${PREWEDDING}/${section}/${Date.now()}-${base}`
    await file.move(dest)
    const thumbSrc = bucket.file(thumbObjectName(name))
    const [hasThumb] = await thumbSrc.exists()
    if (hasThumb) {
      const thumbDest = thumbObjectName(dest)
      const [thumbTaken] = await bucket.file(thumbDest).exists()
      if (!thumbTaken) await thumbSrc.move(thumbDest)
    }
    await remapCoverOnMove(bucket, name, dest)
    moved += 1
  }

  invalidateAlbumListCache(albumPrefix(PREWEDDING))

  res.json({ ok: true, moved })
}
