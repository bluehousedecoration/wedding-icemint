import type { MediaListResponse } from '../config/mediaApi'

type Entry = { data: MediaListResponse; expires: number }

const CACHE_MS = 20_000
const store = new Map<string, Entry>()

export function getCachedMediaList(key: string): MediaListResponse | null {
  const entry = store.get(key)
  if (!entry) return null
  if (Date.now() > entry.expires) {
    store.delete(key)
    return null
  }
  return entry.data
}

export function setCachedMediaList(key: string, data: MediaListResponse): void {
  store.set(key, { data, expires: Date.now() + CACHE_MS })
}

export function invalidateMediaListCache(albumPrefix?: string): void {
  for (const key of store.keys()) {
    if (!albumPrefix || key.startsWith(`${albumPrefix}|`)) {
      store.delete(key)
    }
  }
}

export function mediaListCacheKey(
  album: string,
  page: number,
  pageSize: number,
  section?: string,
  pinCover?: string,
): string {
  return `${album}|${section ?? ''}|${pinCover ?? ''}|${page}|${pageSize}`
}