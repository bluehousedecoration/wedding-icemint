import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { GiftEnvelope } from '../components/GiftEnvelope'
import { HomeActionMenu } from '../components/HomeActionMenu'
import { HomePreweddingTeaser } from '../components/HomePreweddingTeaser'
import { InvitationIntro } from '../components/InvitationIntro'
import { InvitationVideoIntro } from '../components/InvitationVideoIntro'
import { MediaVideoList } from '../components/MediaVideoList'
import { PageLayout } from '../components/PageLayout'
import { WeddingCountdown } from '../components/WeddingCountdown'
import { siteContent } from '../config/siteContent'
import { publicAssetUrl } from '../lib/assetUrl'
import { useInvitationPdf } from '../hooks/useInvitationPdf'
import {
  hasIntroFinishedThisDocument,
  markIntroFinishedThisDocument,
} from '../lib/introSession'

export function HomePage() {
  const location = useLocation()
  const pdfPath = siteContent.invitationCardPdfUrl?.trim() ?? ''
  const fallbackPath = siteContent.invitationCardUrl?.trim() ?? ''
  const { frontUrl } = useInvitationPdf(pdfPath || undefined)

  const introImage = useMemo(() => {
    if (frontUrl) return frontUrl
    if (fallbackPath) return publicAssetUrl(fallbackPath)
    return ''
  }, [frontUrl, fallbackPath])

  const introVideoPath = siteContent.introVideoUrl?.trim() ?? ''
  const introEnabled = siteContent.introEnabled !== false
  const [introDone, setIntroDone] = useState(
    () => hasIntroFinishedThisDocument() || siteContent.introEnabled === false,
  )

  const onIntroComplete = useCallback(() => {
    markIntroFinishedThisDocument()
    setIntroDone(true)
  }, [])

  const hasVideoIntro = Boolean(introVideoPath)
  const hasCardIntro = Boolean(introImage)
  const introPlaying =
    !introDone && introEnabled && (hasVideoIntro || hasCardIntro)

  const { video } = siteContent

  useEffect(() => {
    if (location.hash !== '#gift-envelope') return
    const id = window.requestAnimationFrame(() => {
      document.getElementById('gift-envelope')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })
    return () => window.cancelAnimationFrame(id)
  }, [location.hash, introDone])

  return (
    <PageLayout contentClassName="page page--home">
      <div className={`home-hub${introPlaying ? ' home-during-intro' : ''}`}>
        <WeddingCountdown />

        <header className="hero home-hero">
          <p className="eyebrow">{siteContent.tagline}</p>
          <h1>{siteContent.couple}</h1>
          <p className="sub couple-names">{siteContent.coupleFullNames}</p>
          <p className="sub home-lead">
            ทุกช่วงเวลาที่ผ่านมา...ทำให้เราได้พบกัน และทุกช่วงเวลาจากนี้...
            เราขอใช้ชีวิตกันไปในเส้นทางเดียวกันตลอดไป
          </p>
          <p className="date">{siteContent.weddingDate}</p>
          <p className="venue">{siteContent.venue}</p>
        </header>

        <section className="gallery-sheet home-teaser" aria-labelledby="home-bts-heading">
          <div className="home-teaser-head">
            <h2 id="home-bts-heading" className="gallery-kicker home-section-title">
              Behind the Scenes
            </h2>
            <p className="gallery-caption">ICE &amp; MINT · {video.subtitle}</p>
          </div>
          {video.mediaAlbumKey ? (
            <MediaVideoList
              albumKey={video.mediaAlbumKey}
              variant="compact"
              companionLink={{
                to: '/pre-wedding#behind-the-scenes',
                label: 'ดู Behind the Scenes',
              }}
            />
          ) : (
            <p className="coming-soon">วิดีโอจะเปิดให้ชมเร็ว ๆ นี้</p>
          )}
        </section>

        <section className="gallery-sheet home-teaser" aria-labelledby="home-prewedding-heading">
          <div className="home-teaser-head">
            <h2 id="home-prewedding-heading" className="gallery-kicker home-section-title">
              รูป Pre-Wedding
            </h2>
            <p className="gallery-caption">แตะหมวดเพื่อดูต่อในอัลบั้มเต็ม</p>
          </div>
          <HomePreweddingTeaser />
        </section>

        <HomeActionMenu />

        <GiftEnvelope />

        <section className="hint home-seat-hint">
          <p>สแกน QR บนการ์ดเชิญ → เปิดหน้าโต๊ะทันที (รหัสแขกไม่เปลี่ยนเมื่อย้ายโต๊ะ)</p>
        </section>
      </div>

      {introPlaying && hasVideoIntro ? (
        <InvitationVideoIntro
          videoPath={introVideoPath}
          coverTitle={siteContent.video.title}
          onComplete={onIntroComplete}
        />
      ) : null}
      {introPlaying && !hasVideoIntro && introImage ? (
        <InvitationIntro cardUrl={introImage} onComplete={onIntroComplete} />
      ) : null}
      {!introDone && !hasVideoIntro && !introImage && pdfPath ? (
        <p className="status intro-wait-card">กำลังเตรียมการ์ดเชิญ…</p>
      ) : null}
    </PageLayout>
  )
}