export const LIST_ALBUM_KEYS = [
  'vdo-present',
  'vdo-wedding-day',
  'prewedding',
  'wedding-day',
] as const

export const UPLOAD_ALBUM_KEYS = ['guest-photos', 'guest-videos'] as const

export type ListAlbumKey = (typeof LIST_ALBUM_KEYS)[number]
export type UploadAlbumKey = (typeof UPLOAD_ALBUM_KEYS)[number]

export function getAlbumsMap(): Record<string, string> {
  const raw = process.env.DRIVE_ALBUMS_JSON
  if (!raw?.trim()) return {}
  try {
    return JSON.parse(raw) as Record<string, string>
  } catch {
    return {}
  }
}

export function getAllowedOrigins(): string[] {
  const raw =
    process.env.ALLOWED_ORIGINS ??
    'https://icemintwedding20dec26.com,http://127.0.0.1:5173,http://localhost:5173'
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024
/** วิดีโอที่ส่งทั้งก้อนในคำขอเดียว — ไม่ตามขีดแบ่งชิ้น */
export const MAX_INLINE_VIDEO_BYTES = 200 * 1024 * 1024
/** วิดีโอทีมงานส่งเป็นชิ้น แล้วบีบอัด ~720p (ไฟล์กล้องมักเกิน 200 MB) */
export const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024
export const TEAM_VIDEO_CHUNK_BYTES = 20 * 1024 * 1024

/** Short Movie — ก่อนเวลานี้ไม่เสิร์ฟไฟล์เต็ม ให้แขกดูแค่ตัวอย่าง */
export const SHORT_MOVIE_ALBUM = 'vdo-wedding-day'
export const SHORT_MOVIE_UNLOCK_AT_MS = Date.parse('2026-12-20T20:00:00+07:00')

export function isShortMoviePreviewOnly(now = Date.now()): boolean {
  return now < SHORT_MOVIE_UNLOCK_AT_MS
}

export function formatByteLimit(bytes: number): string {
  const gb = bytes / (1024 * 1024 * 1024)
  if (gb >= 1 && Math.abs(gb - Math.round(gb)) < 1e-6) return `${Math.round(gb)} GB`
  return `${Math.round(bytes / (1024 * 1024))} MB`
}
