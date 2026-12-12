import type { Request, Response } from 'express'
import { MAX_VIDEO_BYTES, TEAM_VIDEO_CHUNK_BYTES } from '../config'
import { getMediaBucket } from '../gcsMedia'
import { resolveTeamObjectName, validateTeamMime } from '../teamObjectName'
import {
  isTeamAlbum,
  MAX_TEAM_PHOTO_BYTES,
  TEAM_ALBUMS,
  teamTokenMatches,
} from '../teamAccess'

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

export async function handleTeamUploadPrepare(req: Request, res: Response): Promise<void> {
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
  const section = String(body.section ?? '').trim()
  const fileName = String(body.fileName ?? '')
  const fileMime = String(body.mime ?? 'application/octet-stream')
  const fileSize = Number(body.size ?? 0)

  if (!isTeamAlbum(album) || !teamTokenMatches(token) || !fileName.trim()) {
    res.status(404).json({ error: 'not_found' })
    return
  }

  const albumMeta = TEAM_ALBUMS[album]
  const maxBytes = albumMeta.kind === 'video' ? MAX_VIDEO_BYTES : MAX_TEAM_PHOTO_BYTES
  if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > maxBytes) {
    res.status(413).json({ error: 'file_too_large', maxBytes })
    return
  }
  if (!validateTeamMime(album, fileMime)) {
    res.status(400).json({ error: 'invalid_mime' })
    return
  }

  const resolved = await resolveTeamObjectName(bucket, album, fileName, section)
  if ('error' in resolved) {
    res.status(400).json({ error: resolved.error })
    return
  }

  if (albumMeta.kind === 'video') {
    res.json({
      uploadMode: 'chunked',
      fileId: resolved.objectName,
      contentType: fileMime,
      maxBytes,
      chunkBytes: TEAM_VIDEO_CHUNK_BYTES,
    })
    return
  }

  const file = bucket.file(resolved.objectName)
  const [uploadUrl] = await file.getSignedUrl({
    version: 'v4',
    action: 'write',
    expires: Date.now() + 30 * 60 * 1000,
    contentType: fileMime,
    extensionHeaders: {
      'x-goog-content-length-range': `0,${maxBytes}`,
    },
  })

  res.json({
    uploadMode: 'direct',
    uploadUrl,
    fileId: resolved.objectName,
    contentType: fileMime,
    maxBytes,
  })
}