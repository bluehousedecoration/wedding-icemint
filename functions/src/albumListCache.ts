import type { File } from '@google-cloud/storage'

type CachedRow = { name: string; updated: string }

type CacheEntry = {
  rows: CachedRow[]
  expires: number
}

const CACHE_MS = 45_000
const store = new Map<string, CacheEntry>()

function cacheKey(prefix: string): string {
  return prefix
}

export function putListedFiles(prefix: string, files: File[]): void {
  const rows: CachedRow[] = []
  for (const file of files) {
    if (!file.name || file.name.endsWith('/')) continue
    rows.push({
      name: file.name,
      updated: String(file.metadata.updated ?? ''),
    })
  }
  store.set(cacheKey(prefix), {
    rows,
    expires: Date.now() + CACHE_MS,
  })
}

export function getListedFiles(prefix: string): CachedRow[] | null {
  const entry = store.get(cacheKey(prefix))
  if (!entry) return null
  if (Date.now() > entry.expires) {
    store.delete(cacheKey(prefix))
    return null
  }
  return entry.rows
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic)$/i
const VIDEO_EXT = /\.(mp4|mov|webm)$/i

export function rowMatchesKind(name: string, videoMode: boolean): boolean {
  const lower = name.toLowerCase()
  if (lower.includes('.thumb.webp')) return false
  if (lower.endsWith('.json') || lower.includes('/_')) return false
  if (videoMode) return VIDEO_EXT.test(lower)
  if (VIDEO_EXT.test(lower)) return false
  if (IMAGE_EXT.test(lower)) return true
  // ไฟล์รูปบางไฟล์ไม่มีนามสกุล — รวมไว้ (เดิมดูจาก mime บน metadata)
  const base = lower.split('/').pop() ?? ''
  return base.length > 0 && !base.endsWith('.thumb.webp')
}

/** ใช้เมื่อต้อง mime จาก metadata — fallback จากนามสกุล */
export function fileMimeFromRow(name: string, videoMode: boolean): string {
  if (videoMode) {
    if (name.toLowerCase().endsWith('.mov')) return 'video/quicktime'
    if (name.toLowerCase().endsWith('.webm')) return 'video/webm'
    return 'video/mp4'
  }
  const lower = name.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.gif')) return 'image/gif'
  if (lower.endsWith('.heic')) return 'image/heic'
  return 'image/jpeg'
}

export function invalidateAlbumListCache(prefix: string): void {
  store.delete(cacheKey(prefix))
}