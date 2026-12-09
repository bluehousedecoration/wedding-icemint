import type { Request, Response } from 'express'
import { invalidateAlbumListCache } from '../albumListCache'
import { albumPrefix, getMediaBucket, objectNameFromId } from '../gcsMedia'
import {
  createStoredAlbum,
  PREWEDDING,
  setStoredAlbumCover,
  summarizeSections,
  summarizeWeddingDaySections,
  WEDDING_DAY,
} from '../preweddingAlbums'
import { teamTokenMatches } from '../teamAccess'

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

export async function handleListSections(
  req: Request,
  res: Response,
  publicBase: string,
): Promise<void> {
  const album = String(req.query.album ?? '')
  if (album !== PREWEDDING && album !== WEDDING_DAY) {
    res.status(400).json({ error: 'invalid_album' })
    return
  }
  const bucket = getMediaBucket()
  if (!bucket) {
    res.status(503).json({ error: 'storage_not_configured' })
    return
  }
  const sections =
    album === PREWEDDING
      ? await summarizeSections(bucket, publicBase)
      : await summarizeWeddingDaySections(bucket, publicBase)
  res.setHeader('Cache-Control', 'private, max-age=15')
  res.json({ album, sections })
}

export async function handleCreateSection(req: Request, res: Response): Promise<void> {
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
  const title = String(body.title ?? '')
  if (album !== PREWEDDING || !teamTokenMatches(token)) {
    res.status(404).json({ error: 'not_found' })
    return
  }

  try {
    const created = await createStoredAlbum(bucket, title)
    res.json({
      id: created.id,
      title: created.title,
      count: 0,
      coverUrl: null,
      coverId: null,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : ''
    if (message === 'invalid_title') {
      res.status(400).json({ error: 'invalid_title' })
      return
    }
    if (message === 'title_exists') {
      res.status(409).json({ error: 'title_exists' })
      return
    }
    throw err
  }
}

export async function handleSetSectionCover(
  req: Request,
  res: Response,
  publicBase: string,
): Promise<void> {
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
  const fileId = String(body.fileId ?? '')
  if (album !== PREWEDDING || !teamTokenMatches(token)) {
    res.status(404).json({ error: 'not_found' })
    return
  }

  const objectName = objectNameFromId(fileId)
  if (!objectName) {
    res.status(400).json({ error: 'invalid_cover' })
    return
  }

  try {
    await setStoredAlbumCover(bucket, section, objectName)
  } catch (err) {
    const message = err instanceof Error ? err.message : ''
    if (message === 'invalid_section') {
      res.status(400).json({ error: 'invalid_section' })
      return
    }
    if (message === 'invalid_cover') {
      res.status(400).json({ error: 'invalid_cover' })
      return
    }
    throw err
  }

  invalidateAlbumListCache(albumPrefix(PREWEDDING))

  const sections = await summarizeSections(bucket, publicBase)
  const updated = sections.find((item) => item.id === section)
  if (!updated) {
    res.status(400).json({ error: 'invalid_section' })
    return
  }
  res.json(updated)
}
