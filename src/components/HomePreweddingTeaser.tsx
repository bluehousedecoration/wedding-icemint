import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMediaSections, isMediaApiConfigured, type MediaSection } from '../config/mediaApi'
import { siteContent } from '../config/siteContent'

export function HomePreweddingTeaser() {
  const [sections, setSections] = useState<MediaSection[] | null>(null)
  const apiReady = isMediaApiConfigured()
  const demo =
    siteContent.mediaDemoUntilDriveReady !== false && !apiReady

  useEffect(() => {
    if (!apiReady && !demo) return
    if (!apiReady) return
    let cancelled = false
    void fetchMediaSections('prewedding')
      .then((list) => {
        if (!cancelled) {
          setSections(list.filter((item) => item.count > 0 && item.id !== 'unsorted').slice(0, 4))
        }
      })
      .catch(() => {
        if (!cancelled) setSections([])
      })
    return () => {
      cancelled = true
    }
  }, [apiReady, demo])

  if (!apiReady && !demo) {
    return (
      <p className="coming-soon home-teaser-empty">รูป Pre-Wedding จะแสดงที่นี่เมื่อเชื่อมอัลบั้มแล้ว</p>
    )
  }

  if (demo && !apiReady) {
    return (
      <Link className="action home-teaser-cta" to="/pre-wedding">
        ดูรูป Pre-Wedding (ตัวอย่าง)
      </Link>
    )
  }

  if (sections === null) {
    return <p className="status home-teaser-empty">กำลังโหลดรูป…</p>
  }

  if (sections.length === 0) {
    return <p className="coming-soon home-teaser-empty">ยังไม่มีรูป Pre-Wedding ในอัลบั้ม</p>
  }

  return (
    <div className="home-prewedding-teaser">
      <ul className="home-section-scroll">
        {sections.map((item) => (
          <li key={item.id}>
            <Link to="/pre-wedding" className="home-section-card">
              <span className="home-section-cover-wrap">
                {item.coverUrl ? (
                  <img className="home-section-cover" src={item.coverUrl} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="home-section-cover-empty" aria-hidden="true" />
                )}
              </span>
              <span className="home-section-copy">
                <span className="home-section-title">{item.title}</span>
                <span className="home-section-count">{item.count.toLocaleString('th-TH')} รูป</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link className="action home-teaser-cta" to="/pre-wedding">
        ดูอัลบั้มทั้งหมด
      </Link>
    </div>
  )
}