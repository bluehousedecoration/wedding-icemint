import { MediaAlbumSection } from '../components/MediaAlbumSection'
import { MediaVideoList } from '../components/MediaVideoList'
import { PreweddingAlbumBrowser } from '../components/PreweddingAlbumBrowser'
import { PageLayout } from '../components/PageLayout'
import { isMediaApiConfigured } from '../config/mediaApi'
import { siteContent } from '../config/siteContent'

const preweddingAlbum = siteContent.photoAlbums.find((item) => item.id === 'prewedding')

export function PreWeddingPage() {
  const apiReady = isMediaApiConfigured()
  const demo = siteContent.mediaDemoUntilDriveReady !== false && !apiReady
  const { video, preWeddingPage } = siteContent

  return (
    <PageLayout title="Pre Wedding" contentClassName="page page--gallery">
      <header className="hero compact gallery-hero">
        <p className="eyebrow">Pre Wedding</p>
        <h1>Pre Wedding</h1>
        <p className="sub">
          {apiReady
            ? preWeddingPage.guestSubReady
            : demo
              ? preWeddingPage.guestSubDemo
              : preWeddingPage.guestSubPending}
        </p>
      </header>

      <div className="prewedding-stack">
        <section
          id="behind-the-scenes"
          className="gallery-sheet prewedding-block video-section"
          aria-labelledby="behind-the-scenes-heading"
        >
          <h2 id="behind-the-scenes-heading" className="gallery-kicker">
            {video.title}
          </h2>
          <p className="gallery-caption">{video.subtitle}</p>
          {video.mediaAlbumKey ? (
            <MediaVideoList albumKey={video.mediaAlbumKey} />
          ) : (
            <p className="coming-soon">วิดีโอจะเปิดให้ชมเร็ว ๆ นี้</p>
          )}
        </section>

        {preweddingAlbum ? (
          <section className="gallery-sheet prewedding-block" aria-labelledby="prewedding-photos-heading">
            <h2 id="prewedding-photos-heading" className="gallery-kicker">
              {preWeddingPage.photosTitle}
            </h2>
            <p className="gallery-caption">{preweddingAlbum.description}</p>
            {apiReady ? (
              <PreweddingAlbumBrowser album={preweddingAlbum} />
            ) : demo ? (
              <MediaAlbumSection album={preweddingAlbum} />
            ) : (
              <p className="coming-soon">กำลังเชื่อมอัลบั้มจากช่างภาพ</p>
            )}
          </section>
        ) : null}
      </div>
    </PageLayout>
  )
}