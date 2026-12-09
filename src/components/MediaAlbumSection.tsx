import type { PhotoAlbum } from '../config/siteContent'
import type { MediaAlbumKey } from '../config/mediaApi'
import { useMediaAlbum } from '../hooks/useMediaAlbum'
import { MediaGalleryGrid } from './MediaGalleryGrid'

type MediaAlbumSectionProps = {
  album: PhotoAlbum
  section?: string
  /** object name ของภาพปกที่ตั้งไว้ — โชว์รูปแรกใหญ่และไม่ซ้ำในกริด */
  pinCover?: string | null
  /** จำนวนรูปทั้งหมดในอัลบั้ม (จากหมวด) — ใช้แสดง +N บนภาพสุดท้ายก่อน API ส่ง total */
  sectionPhotoCount?: number
}

function resolveAlbumKey(album: PhotoAlbum): MediaAlbumKey | undefined {
  return album.mediaAlbumKey
}

export function MediaAlbumSection({ album, section, pinCover, sectionPhotoCount }: MediaAlbumSectionProps) {
  const key = resolveAlbumKey(album)
  const coverPin = pinCover?.trim() || undefined
  const { items, loading, error, hasMore, total, loadMore, loadingMore, enabled, demoMode } =
    useMediaAlbum(key, 18, section, coverPin)
  const totalCount = total ?? sectionPhotoCount ?? null

  if (!key) return null

  if (!enabled) return null

  return (
    <>
      {demoMode ? (
        <p className="hint media-demo-banner" role="status">
          ตัวอย่างชั่วคราว — เมื่อตั้ง Drive แล้วดู{' '}
          <code>docs/DRIVE-SETUP-TH.md</code>
        </p>
      ) : null}
      <MediaGalleryGrid
      items={items}
      loading={loading}
      error={error}
      hasMore={hasMore}
      totalCount={totalCount}
      loadingMore={loadingMore}
      onLoadMore={loadMore}
      emptyMessage={
        album.id === 'wedding-day'
          ? 'ยังไม่มีรูปจากช่างภาพ — จะแสดงที่นี่เมื่ออัปโหลดแล้ว'
          : 'ยังไม่มีรูปในอัลบั้มนี้'
      }
    />
    </>
  )
}
