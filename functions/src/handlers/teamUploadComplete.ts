import type { Request, Response } from 'express'
import { invalidateAlbumListCache } from '../albumListCache'
import { albumPrefix, getMediaBucket, mimeOf, objectNameFromId } from '../gcsMedia'
import { buildPhotoThumb } from '../imageThumb'
import { thumbObjectName } from '../mediaUrls'
import { assembleChunks } from '../teamChunkStorage'
import { isTeamAlbum, teamTokenMatches } from '../teamAccess'
import { compressTeamVideoInBucket, isTeamVideoAlbum } from '../videoTranscode'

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

export async function handleTeamUploadComplete(req: Request, res: Response): Promise<void> {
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
  const fileId = String(body.fileId ?? '')

  if (!isTeamAlbum(album) || !teamTokenMatches(token)) {
    res.status(404).json({ error: 'not_found' })
    return
  }

  const objectName = objectNameFromId(fileId)
  if (!objectName || !objectName.startsWith(`${album}/`)) {
    res.status(400).json({ error: 'invalid_file' })
    return
  }

  const assembled = await assembleChunks(bucket, objectName)
  const file = bucket.file(objectName)
  const [exists] = await file.exists()
  if (!exists) {
    res.status(400).json({ error: assembled ? 'assemble_failed' : 'missing_file' })
    return
  }

  const mime = mimeOf(file)
  if (mime.startsWith('image/')) {
    const [buf] = await file.download()
    const thumbBuf = await buildPhotoThumb(buf)
    if (thumbBuf) {
      await bucket.file(thumbObjectName(objectName)).save(thumbBuf, {
        contentType: 'image/webp',
        resumable: false,
        metadata: { cacheControl: 'public, max-age=31536000, immutable' },
      })
    }
  } else if (mime.startsWith('video/') && isTeamVideoAlbum(album)) {
    try {
      await compressTeamVideoInBucket(bucket, objectName)
    } catch (err) {
      console.error('[team] video transcode failed:', err)
      res.status(500).json({ error: 'transcode_failed' })
      return
    }
  }

  invalidateAlbumListCache(albumPrefix(album))
  res.json({ ok: true, fileId: objectName })
}