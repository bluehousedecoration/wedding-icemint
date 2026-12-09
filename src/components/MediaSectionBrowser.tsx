import { useEffect, useState } from 'react'
import type { PhotoAlbum } from '../config/siteContent'
import {
  fetchMediaSections,
  type MediaAlbumKey,
  type MediaSection,
} from '../config/mediaApi'
import { MediaAlbumSection } from './MediaAlbumSection'

type SectionAlbumKey = Extract<MediaAlbumKey, 'prewedding' | 'wedding-day'>

type MediaSectionBrowserProps = {
  album: PhotoAlbum
  sectionAlbum: SectionAlbumKey
  /** แสดงการ์ดหมวดแม้ count = 0 (ใช้กับภาพวันงาน) */
  showEmptySections?: boolean
}

export function MediaSectionBrowser({
  album,
  sectionAlbum,
  showEmptySections = false,
}: MediaSectionBrowserProps) {
  const [sections, setSections] = useState<MediaSection[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void fetchMediaSections(sectionAlbum)
      .then((next) => {
        if (!cancelled) setSections(next)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'โหลดไม่สำเร็จ')
      })
    return () => {
      cancelled = true
    }
  }, [sectionAlbum])

  if (error && !sections) {
    return <p className="status error">โหลดอัลบั้มไม่สำเร็จ — ลองใหม่ภายหลัง</p>
  }

  if (!sections) {
    return <p className="status">กำลังโหลดอัลบั้ม…</p>
  }

  const visible = showEmptySections
    ? sections.filter((item) => item.id !== 'unsorted')
    : sections.filter((item) => item.count > 0)
  const open = visible.find((item) => item.id === openId) ?? null

  if (open) {
    return (
      <div className="section-open">
        <button type="button" className="action section-back" onClick={() => setOpenId(null)}>
          อัลบั้มทั้งหมด
        </button>
        <p className="gallery-kicker">{open.title}</p>
        <p className="gallery-caption">{open.count.toLocaleString('th-TH')} รูป</p>
        <MediaAlbumSection
          key={open.id}
          album={album}
          section={open.id}
          pinCover={open.coverId}
          sectionPhotoCount={open.count}
        />
      </div>
    )
  }

  if (visible.length === 0) {
    return <p className="coming-soon">ยังไม่มีรูปในอัลบั้มนี้</p>
  }

  return (
    <ul className="section-grid">
      {visible.map((item) => (
        <li key={item.id}>
          <button type="button" className="section-card" onClick={() => setOpenId(item.id)}>
            <span className="section-cover-wrap">
              {item.coverUrl ? (
                <img className="section-cover" src={item.coverUrl} alt="" loading="lazy" decoding="async" />
              ) : (
                <span className="section-cover-empty" aria-hidden="true" />
              )}
            </span>
            <span className="section-copy">
              <span className="section-title">{item.title}</span>
              <span className="section-count">{item.count.toLocaleString('th-TH')} รูป</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}