import type { Request, Response } from 'express'
import { getMediaBucket } from '../gcsMedia'
import {
  createStoredAlbum,
  PREWEDDING,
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

export async function handleListSections(req: Request, res: Response): Promise<void> {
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
      ? await summarizeSections(bucket)
      : await summarizeWeddingDaySections(bucket)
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
    res.json({ id: created.id, title: created.title, count: 0, coverUrl: null })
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
