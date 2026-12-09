import { MediaVideoList } from '../components/MediaVideoList'
import { PageLayout } from '../components/PageLayout'
import { siteContent } from '../config/siteContent'

const { eventRecap, ourStoryPage } = siteContent

export function VdoPresentPage() {
  return (
    <PageLayout title={ourStoryPage.title} contentClassName="page page--gallery">
      <header className="hero compact gallery-hero">
        <p className="eyebrow">{ourStoryPage.eyebrow}</p>
        <h1>{ourStoryPage.title}</h1>
        <p className="sub">{ourStoryPage.subtitle}</p>
      </header>

      <section
        className="gallery-sheet prewedding-block video-section"
        aria-labelledby="short-movie-heading"
      >
        <h2 id="short-movie-heading" className="gallery-kicker gallery-kicker--spaced">
          {eventRecap.title}
        </h2>
        <p className="gallery-caption">{eventRecap.subtitle}</p>
        {eventRecap.mediaAlbumKey ? (
          <MediaVideoList
            albumKey={eventRecap.mediaAlbumKey}
            unlockAt={eventRecap.unlockAt}
            previewSeconds={eventRecap.previewSeconds ?? 45}
          />
        ) : (
          <p className="coming-soon">วิดีโอจะเปิดให้ชมเร็ว ๆ นี้</p>
        )}
      </section>
    </PageLayout>
  )
}