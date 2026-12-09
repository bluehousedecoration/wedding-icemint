import type { Request, Response } from 'express'
import { invalidateAlbumListCache } from '../albumListCache'
import { albumPrefix, getMediaBucket, mimeOf, objectNameFromId } from '../gcsMedia'
import { isThumbAsset, thumbObjectName } from '../mediaUrls'
import {
  clearCoversForDeleted,
  PREWEDDING,
  sectionOfObject,
} from '../preweddingAlbums'
import { teamTokenMatches } from '../teamAccess'

const MAX_DELETE = 40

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

export async function handleDelete(req: Request, res: Response): Promise<void> {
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
  const fileIds = Array.isArray(body.fileIds) ? body.fileIds.map((id) => String(id)) : []
  if (album !== PREWEDDING || !teamTokenMatches(token)) {
    res.status(404).json({ error: 'not_found' })
    return
  }
  if (!fileIds.length || fileIds.length > MAX_DELETE) {
    res.status(400).json({ error: 'invalid_files' })
    return
  }

  const deleted: string[] = []
  for (const fileId of fileIds) {
    const name = objectNameFromId(fileId)
    if (!name || !name.startsWith(`${PREWEDDING}/`) || isThumbAsset(name)) continue
    if (sectionOfObject(name) == null) continue
    const file = bucket.file(name)
    const [exists] = await file.exists()
    if (!exists || !mimeOf(file).startsWith('image/')) continue
    await file.delete({ ignoreNotFound: true })
    await bucket.file(thumbObjectName(name)).delete({ ignoreNotFound: true })
    deleted.push(name)
  }

  if (deleted.length > 0) {
    await clearCoversForDeleted(bucket, deleted)
    invalidateAlbumListCache(albumPrefix(PREWEDDING))
  }

  res.json({ ok: true, deleted: deleted.length })
}