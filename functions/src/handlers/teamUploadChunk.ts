import Busboy from 'busboy'
import type { Request, Response } from 'express'
import { MAX_VIDEO_BYTES, TEAM_VIDEO_CHUNK_BYTES } from '../config'
import { getMediaBucket, objectNameFromId } from '../gcsMedia'
import { chunkPartPath } from '../teamChunkStorage'
import { isTeamAlbum, teamTokenMatches } from '../teamAccess'

const MAX_CHUNK_BYTES = 26 * 1024 * 1024

async function requestBodyBuffer(req: Request): Promise<Buffer> {
  const raw = (req as Request & { rawBody?: Buffer }).rawBody
  if (raw?.length) return raw
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  return Buffer.concat(chunks)
}

export async function handleTeamUploadChunk(req: Request, res: Response): Promise<void> {
  const bucket = getMediaBucket()
  if (!bucket) {
    res.status(503).json({ error: 'storage_not_configured' })
    return
  }

  const body = await requestBodyBuffer(req)
  if (!body.length) {
    res.status(400).json({ error: 'empty_body' })
    return
  }

  return new Promise((resolve) => {
    const bb = Busboy({
      headers: req.headers,
      limits: { fileSize: MAX_CHUNK_BYTES + 1024 },
    })
    let album = ''
    let token = ''
    let fileId = ''
    let chunkIndex = -1
    let totalChunks = 0
    let fileBuffer: Buffer | null = null
    let fileTooLarge = false

    bb.on('field', (name, val) => {
      if (name === 'album') album = String(val)
      if (name === 'token') token = String(val)
      if (name === 'fileId') fileId = String(val)
      if (name === 'chunkIndex') chunkIndex = Number(val)
      if (name === 'totalChunks') totalChunks = Number(val)
    })

    bb.on('file', (_name, stream) => {
      const chunks: Buffer[] = []
      stream.on('data', (d: Buffer) => chunks.push(d))
      stream.on('limit', () => {
        fileTooLarge = true
      })
      stream.on('end', () => {
        fileBuffer = Buffer.concat(chunks)
      })
    })

    bb.on('error', () => {
      res.status(400).json({ error: 'upload_parse_failed' })
      resolve()
    })

    bb.on('finish', async () => {
      try {
        if (!isTeamAlbum(album) || !teamTokenMatches(token)) {
          res.status(404).json({ error: 'not_found' })
          resolve()
          return
        }
        const objectName = objectNameFromId(fileId)
        if (!objectName || !objectName.startsWith(`${album}/`)) {
          res.status(400).json({ error: 'invalid_file' })
          resolve()
          return
        }
        const maxChunks = Math.ceil(MAX_VIDEO_BYTES / TEAM_VIDEO_CHUNK_BYTES)
        if (
          !Number.isInteger(chunkIndex) ||
          chunkIndex < 0 ||
          !Number.isInteger(totalChunks) ||
          totalChunks < 1 ||
          chunkIndex >= totalChunks
        ) {
          res.status(400).json({ error: 'invalid_chunk' })
          resolve()
          return
        }
        if (totalChunks > maxChunks) {
          res.status(413).json({ error: 'file_too_large' })
          resolve()
          return
        }
        if (fileTooLarge || !fileBuffer) {
          res.status(413).json({ error: 'file_too_large' })
          resolve()
          return
        }

        const partPath = chunkPartPath(objectName, chunkIndex)
        await bucket.file(partPath).save(fileBuffer, {
          resumable: false,
          metadata: { cacheControl: 'private, no-store' },
        })

        res.json({ ok: true, chunkIndex, totalChunks })
      } catch (err) {
        console.error('[team] chunk error:', err)
        res.status(500).json({ error: 'upload_failed' })
      }
      resolve()
    })

    bb.end(body)
  })
}