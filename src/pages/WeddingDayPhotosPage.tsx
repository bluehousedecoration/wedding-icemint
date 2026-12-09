import { MediaAlbumSection } from '../components/MediaAlbumSection'
import { MediaSectionBrowser } from '../components/MediaSectionBrowser'
import { PageLayout } from '../components/PageLayout'
import { isMediaApiConfigured } from '../config/mediaApi'
import { siteContent } from '../config/siteContent'

const weddingDayAlbum = siteContent.weddingDayPhotos

export function WeddingDayPhotosPage() {
  const apiReady = isMediaApiConfigured()
  const demo = siteContent.mediaDemoUntilDriveReady !== false && !apiReady

  return (
    <PageLayout title="ภาพวันงาน" contentClassName="page page--gallery">
      <header className="hero compact gallery-hero">
        <p className="eyebrow">Gallery</p>
        <h1>ภาพวันงาน</h1>
        <p className="sub">
          {apiReady
            ? weddingDayAlbum.description
            : demo
              ? 'แสดงตัวอย่างชั่วคราว — ตั้ง Drive ตาม docs/DRIVE-SETUP-TH.md'
              : 'กำลังเชื่อมอัลบั้มจากช่างภาพ'}
        </p>
      </header>

      <section className="gallery-sheet" aria-label={weddingDayAlbum.title}>
        <p className="gallery-kicker">{weddingDayAlbum.sectionKicker}</p>
        <p className="gallery-caption">{weddingDayAlbum.sectionHint}</p>
        {apiReady ? (
          <MediaSectionBrowser
            album={{
              id: weddingDayAlbum.id,
              title: weddingDayAlbum.title,
              description: weddingDayAlbum.description,
              mediaAlbumKey: 'wedding-day',
            }}
            sectionAlbum="wedding-day"
            showEmptySections
          />
        ) : demo ? (
          <MediaAlbumSection
            album={{
              id: weddingDayAlbum.id,
              title: weddingDayAlbum.title,
              description: weddingDayAlbum.description,
              mediaAlbumKey: 'wedding-day',
            }}
          />
        ) : (
          <p className="coming-soon">เร็ว ๆ นี้</p>
        )}
      </section>
    </PageLayout>
  )
}