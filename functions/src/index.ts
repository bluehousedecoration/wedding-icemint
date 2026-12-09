import { onRequest } from 'firebase-functions/v2/https'
import express from 'express'
import { getAllowedOrigins } from './config'
import { handleFile } from './handlers/file'
import { handleGuestLibrary, handleMine } from './handlers/guestLibrary'
import { handleList } from './handlers/list'
import { handleDelete } from './handlers/delete'
import { handleMove } from './handlers/move'
import {
  handleCreateSection,
  handleListSections,
  handleSetSectionCover,
} from './handlers/sections'
import { handleShare } from './handlers/share'
import { handleTeamPage } from './handlers/teamPage'
import { handleTeamUpload } from './handlers/teamUpload'
import { handleTeamUploadComplete } from './handlers/teamUploadComplete'
import { handleTeamUploadChunk } from './handlers/teamUploadChunk'
import { handleTeamUploadPrepare } from './handlers/teamUploadPrepare'
import { isMediaBucketConfigured, MEDIA_BUCKET } from './gcsMedia'

const uploadCounts = new Map<string, { count: number; reset: number }>()
const UPLOAD_LIMIT = 30
const TEAM_UPLOAD_LIMIT = 400
const UPLOAD_WINDOW_MS = 60 * 60 * 1000

function clientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for']
  if (typeof fwd === 'string') return fwd.split(',')[0]?.trim() ?? 'unknown'
  return req.ip ?? 'unknown'
}

function rateLimitUpload(
  req: express.Request,
  res: express.Response,
  limit = UPLOAD_LIMIT,
): boolean {
  const ip = `${limit}:${clientIp(req)}`
  const now = Date.now()
  const entry = uploadCounts.get(ip)
  if (!entry || now > entry.reset) {
    uploadCounts.set(ip, { count: 1, reset: now + UPLOAD_WINDOW_MS })
    return true
  }
  if (entry.count >= limit) {
    res.status(429).json({ error: 'rate_limited' })
    return false
  }
  entry.count++
  return true
}

function publicBaseFromReq(req: express.Request): string {
  const envBase = process.env.MEDIA_PUBLIC_BASE?.replace(/\/$/, '')
  if (envBase) return envBase
  const host = req.get('host') ?? ''
  const proto = req.get('x-forwarded-proto') ?? 'https'
  const path = req.originalUrl || req.url
  const idx = path.indexOf('/media/')
  if (idx > 0) {
    return `${proto}://${host}${path.slice(0, idx)}`
  }
  let base = `${proto}://${host}`
  // คำขอแบบ …cloudfunctions.net/media/… ไม่มีชื่อฟังก์ชันใน path
  if (host.includes('.cloudfunctions.net') && !base.endsWith('/mediaApi')) {
    base = `${base}/mediaApi`
  }
  return base
}

function createApp(): express.Express {
  const app = express()

  app.use((req, res, next) => {
    const origin = req.headers.origin
    const allowed = getAllowedOrigins()
    if (origin && allowed.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Vary', 'Origin')
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    if (req.method === 'OPTIONS') {
      res.status(204).end()
      return
    }
    next()
  })

  app.get('/media/list', async (req, res) => {
    try {
      await handleList(req, res, publicBaseFromReq(req))
    } catch {
      res.status(500).json({ error: 'list_failed' })
    }
  })

  app.get('/media/sections', async (req, res) => {
    try {
      await handleListSections(req, res, publicBaseFromReq(req))
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'list_failed' })
    }
  })

  app.post('/media/sections', async (req, res) => {
    if (!rateLimitUpload(req, res, 60)) return
    try {
      await handleCreateSection(req, res)
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'create_failed' })
    }
  })

  app.post('/media/section-cover', async (req, res) => {
    if (!rateLimitUpload(req, res, 60)) return
    try {
      await handleSetSectionCover(req, res, publicBaseFromReq(req))
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'cover_failed' })
    }
  })

  app.post('/media/move', async (req, res) => {
    if (!rateLimitUpload(req, res, 60)) return
    try {
      await handleMove(req, res)
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'move_failed' })
    }
  })

  app.post('/media/delete', async (req, res) => {
    if (!rateLimitUpload(req, res, 60)) return
    try {
      await handleDelete(req, res)
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'delete_failed' })
    }
  })

  app.get('/media/file', async (req, res) => {
    try {
      await handleFile(req, res)
    } catch {
      if (!res.headersSent) res.status(500).send('stream_failed')
    }
  })

  app.get('/media/guest', async (req, res) => {
    if (!rateLimitUpload(req, res, 200)) return
    try {
      await handleGuestLibrary(req, res, publicBaseFromReq(req))
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'list_failed' })
    }
  })

  app.get('/media/mine', async (req, res) => {
    if (!rateLimitUpload(req, res, 60)) return
    try {
      await handleMine(req, res, publicBaseFromReq(req))
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'list_failed' })
    }
  })

  app.post('/media/share', async (req, res) => {
    if (!rateLimitUpload(req, res)) return
    try {
      await handleShare(req, res)
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'share_failed' })
    }
  })

  app.post('/media/team', async (req, res) => {
    if (!rateLimitUpload(req, res, TEAM_UPLOAD_LIMIT)) return
    try {
      await handleTeamUpload(req, res)
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'upload_failed' })
    }
  })

  app.post('/media/team/prepare', async (req, res) => {
    if (!rateLimitUpload(req, res, 120)) return
    try {
      await handleTeamUploadPrepare(req, res)
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'upload_failed' })
    }
  })

  app.post('/media/team/chunk', async (req, res) => {
    if (!rateLimitUpload(req, res, TEAM_UPLOAD_LIMIT)) return
    try {
      await handleTeamUploadChunk(req, res)
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'upload_failed' })
    }
  })

  app.post('/media/team/complete', async (req, res) => {
    if (!rateLimitUpload(req, res, TEAM_UPLOAD_LIMIT)) return
    try {
      await handleTeamUploadComplete(req, res)
    } catch {
      if (!res.headersSent) res.status(500).json({ error: 'upload_failed' })
    }
  })

  app.get('/go/:album', (req, res) => {
    handleTeamPage(req, res)
  })

  app.get('/health', (_req, res) => {
    res.json({
      ok: true,
      shareUploadReady: isMediaBucketConfigured(),
      bucket: MEDIA_BUCKET,
    })
  })

  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'ice-mint-wedding mediaApi',
      health: '/health',
      endpoints: {
        list: 'GET /media/list?album=&page=&pageSize=',
        file: 'GET /media/file?id=',
        share: 'POST /media/share',
      },
    })
  })

  return app
}

const mediaApp = createApp()

export const mediaApi = onRequest(
  {
    region: 'asia-southeast1',
    memory: '4GiB',
    timeoutSeconds: 540,
    cors: false,
    secrets: [
      'GOOGLE_SERVICE_ACCOUNT_JSON',
      'DRIVE_ALBUMS_JSON',
      'ALLOWED_ORIGINS',
      'GOOGLE_DRIVE_OAUTH_JSON',
    ],
  },
  mediaApp,
)
