import { MediaVideoList } from '../components/MediaVideoList'
import { PageLayout } from '../components/PageLayout'
import { siteContent } from '../config/siteContent'

const { video } = siteContent

export function VdoPresentPage() {
  return (
    <PageLayout title="VDO present" contentClassName="page page--gallery">
      <header className="hero compact gallery-hero">
        <p className="eyebrow">VDO present</p>
        <h1>VDO present</h1>
        <p className="sub">{video.subtitle}</p>
      </header>

      <section className="gallery-sheet prewedding-block video-section" aria-labelledby="vdo-present-heading">
        <h2 id="vdo-present-heading" className="gallery-kicker gallery-kicker--spaced">
          {video.title}
        </h2>
        {video.mediaAlbumKey ? (
          <MediaVideoList albumKey={video.mediaAlbumKey} />
        ) : (
          <p className="coming-soon">วิดีโอจะเปิดให้ชมเร็ว ๆ นี้</p>
        )}
      </section>
    </PageLayout>
  )
}