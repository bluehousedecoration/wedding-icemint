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
  const { video, eventRecap, preWeddingPage } = siteContent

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
        <section className="gallery-sheet prewedding-block video-section" aria-labelledby="vdo-present-heading">
          <h2 id="vdo-present-heading" className="gallery-kicker gallery-kicker--spaced">
            {video.title}
          </h2>
          <p className="gallery-caption">{video.subtitle}</p>
          {video.mediaAlbumKey ? (
            <MediaVideoList albumKey={video.mediaAlbumKey} />
          ) : (
            <p className="coming-soon">วิดีโอจะเปิดให้ชมเร็ว ๆ นี้</p>
          )}
        </section>

        <section
          className="gallery-sheet prewedding-block video-section"
          aria-labelledby="short-movie-heading"
        >
          <h2 id="short-movie-heading" className="gallery-kicker">
            {eventRecap.title}
          </h2>
          <p className="gallery-caption">{eventRecap.subtitle}</p>
          {eventRecap.mediaAlbumKey ? (
            <MediaVideoList albumKey={eventRecap.mediaAlbumKey} />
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