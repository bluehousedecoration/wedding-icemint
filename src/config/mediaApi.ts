import { getGuestDeviceKey } from '../lib/guestDevice'
import {
  getCachedMediaList,
  invalidateMediaListCache,
  mediaListCacheKey,
  setCachedMediaList,
} from '../lib/mediaListCache'
import { siteContent } from './siteContent'

export type MediaAlbumKey =
  | 'vdo-present'
  | 'vdo-wedding-day'
  | 'prewedding'
  | 'wedding-day'
  | 'wedding-backdrop'

export type MediaListItem = {
  id: string
  name: string
  mime: string
  viewUrl: string
  downloadUrl: string
  thumbUrl: string
}

export type MediaListResponse = {
  album: string
  page: number
  pageSize: number
  hasMore: boolean
  items: MediaListItem[]
}

const PRODUCTION_MEDIA_API_BASE =
  'https://asia-southeast1-ice-mint-wedding.cloudfunctions.net/mediaApi'

export function getMediaApiBase(): string {
  const fromEnv = import.meta.env.VITE_MEDIA_API_BASE?.trim().replace(/\/$/, '')
  if (fromEnv) return fromEnv
  if (import.meta.env.PROD) return PRODUCTION_MEDIA_API_BASE
  return ''
}

export function isMediaApiConfigured(): boolean {
  return Boolean(getMediaApiBase())
}

export type MediaHealthResponse = {
  ok: boolean
  shareUploadReady?: boolean
}

export async function fetchMediaHealth(): Promise<MediaHealthResponse> {
  const base = getMediaApiBase()
  if (!base) throw new Error('media_api_not_configured')

  const res = await fetch(`${base}/health`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`health_failed_${res.status}`)
  return res.json() as Promise<MediaHealthResponse>
}

export type MediaSection = {
  id: string
  title: string
  count: number
  coverUrl: string | null
  coverId?: string | null
}

export async function fetchMediaList(
  album: MediaAlbumKey,
  page: number,
  pageSize = 10,
  section?: string,
  pinCover?: string,
): Promise<MediaListResponse> {
  const base = getMediaApiBase()
  if (!base) throw new Error('media_api_not_configured')

  const params = new URLSearchParams({
    album,
    page: String(page),
    pageSize: String(pageSize),
  })
  if (section) params.set('section', section)
  const pin = pinCover?.trim()
  if (pin) params.set('pinCover', pin)

  const cacheKey = mediaListCacheKey(album, page, pageSize, section, pin)
  const cached = getCachedMediaList(cacheKey)
  if (cached) return cached

  const res = await fetch(`${base}/media/list?${params}`)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? `list_failed_${res.status}`)
  }
  const data = (await res.json()) as MediaListResponse
  setCachedMediaList(cacheKey, data)
  return data
}

export type MediaSectionAlbum = Extract<MediaAlbumKey, 'prewedding' | 'wedding-day'>

export async function fetchMediaSections(album: MediaSectionAlbum): Promise<MediaSection[]> {
  const base = getMediaApiBase()
  if (!base) throw new Error('media_api_not_configured')
  const res = await fetch(`${base}/media/sections?album=${encodeURIComponent(album)}`, {
    cache: 'no-store',
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? `list_failed_${res.status}`)
  }
  const data = (await res.json()) as { sections?: MediaSection[] }
  return data.sections ?? []
}

async function postMediaJson(path: string, body: unknown): Promise<Response> {
  const base = getMediaApiBase()
  if (!base) throw new Error('media_api_not_configured')
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function teamBody(extra: Record<string, unknown>): Record<string, unknown> {
  return { album: 'prewedding', token: siteContent.photographer.teamKey, ...extra }
}

export async function createMediaSection(title: string): Promise<MediaSection> {
  const res = await postMediaJson('/media/sections', teamBody({ title }))
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'create_failed')
  }
  return res.json() as Promise<MediaSection>
}

export async function moveMediaFiles(sectionId: string, fileIds: string[]): Promise<number> {
  const res = await postMediaJson('/media/move', teamBody({ section: sectionId, fileIds }))
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'move_failed')
  }
  const data = (await res.json()) as { moved?: number }
  return data.moved ?? 0
}

export async function deleteMediaFiles(fileIds: string[]): Promise<number> {
  const res = await postMediaJson('/media/delete', teamBody({ fileIds }))
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'delete_failed')
  }
  invalidateMediaListCache('prewedding')
  const data = (await res.json()) as { deleted?: number }
  return data.deleted ?? 0
}

export async function setMediaSectionCover(
  sectionId: string,
  fileId: string,
): Promise<MediaSection> {
  const res = await postMediaJson(
    '/media/section-cover',
    teamBody({ section: sectionId, fileId }),
  )
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'cover_failed')
  }
  return res.json() as Promise<MediaSection>
}

export async function fetchGuestLibrary(
  kind: 'photo' | 'video',
  page: number,
  pageSize = 12,
): Promise<MediaListResponse> {
  const base = getMediaApiBase()
  if (!base) throw new Error('media_api_not_configured')
  const params = new URLSearchParams({
    kind,
    k: siteContent.photographer.teamKey,
    page: String(page),
    pageSize: String(pageSize),
  })
  const res = await fetch(`${base}/media/guest?${params}`, { cache: 'no-store' })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? `list_failed_${res.status}`)
  }
  return res.json() as Promise<MediaListResponse>
}

export async function fetchMyUploads(
  kind: 'photo' | 'video',
  page: number,
  pageSize = 12,
): Promise<MediaListResponse> {
  const base = getMediaApiBase()
  if (!base) throw new Error('media_api_not_configured')
  const params = new URLSearchParams({
    kind,
    key: getGuestDeviceKey(),
    page: String(page),
    pageSize: String(pageSize),
  })
  const res = await fetch(`${base}/media/mine?${params}`, { cache: 'no-store' })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? `list_failed_${res.status}`)
  }
  return res.json() as Promise<MediaListResponse>
}

export async function uploadGuestShare(
  type: 'photo' | 'video',
  sourceLabel: string,
  guestName: string,
  file: Blob,
  fileName: string,
  onProgress?: (percent: number) => void,
): Promise<void> {
  const base = getMediaApiBase()
  if (!base) throw new Error('media_api_not_configured')

  const form = new FormData()
  form.append('type', type)
  form.append('sourceLabel', sourceLabel.trim())
  form.append('guestKey', getGuestDeviceKey())
  form.append('guestName', guestName.trim())
  form.append('file', file, fileName)

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${base}/media/share`)
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100)
        resolve()
        return
      }
      try {
        const body = JSON.parse(xhr.responseText) as { error?: string }
        reject(new Error(body.error?.trim() || 'upload_failed'))
      } catch {
        reject(new Error('upload_failed'))
      }
    }
    xhr.onerror = () => reject(new Error('network_error'))
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        onProgress?.(Math.round((ev.loaded / ev.total) * 100))
      }
    }
    xhr.send(form)
  })
}
