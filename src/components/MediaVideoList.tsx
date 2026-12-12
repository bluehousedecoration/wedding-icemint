import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import type { MediaListItem } from '../config/mediaApi'
import { siteContent } from '../config/siteContent'
import { useMediaAlbum } from '../hooks/useMediaAlbum'
import type { MediaAlbumKey } from '../config/mediaApi'
import { formatUnlockCountdown, useMediaUnlock } from '../hooks/useMediaUnlock'
import { publicAssetUrl } from '../lib/assetUrl'
import { MediaLightbox } from './MediaLightbox'

type MediaVideoListProps = {
  albumKey: MediaAlbumKey
  emptyMessage?: string
  unlockAt?: string
  previewSeconds?: number
  variant?: 'default' | 'compact'
  /** แถวปุ่มคู่กับขยายเต็มจอ (ใช้บนหน้าแรกแบบ compact) */
  companionLink?: { to: string; label: string }
}

function PreviewVideoPlayer({
  src,
  previewSeconds,
  previewLocked,
}: {
  src: string
  previewSeconds: number
  previewLocked: boolean
}) {
  const clamp = useCallback(
    (video: HTMLVideoElement) => {
      if (!previewLocked) return
      if (video.currentTime > previewSeconds) {
        video.currentTime = previewSeconds
        video.pause()
      }
    },
    [previewLocked, previewSeconds],
  )

  const teaserSrc = publicAssetUrl(siteContent.introVideoUrl)
  const playSrc = previewLocked ? teaserSrc : src

  return (
    <video
      className="media-video-player"
      controls
      controlsList="nodownload"
      playsInline
      preload="metadata"
      src={playSrc}
      onContextMenu={(event) => event.preventDefault()}
      onTimeUpdate={(e) => clamp(e.currentTarget)}
      onSeeking={(e) => clamp(e.currentTarget)}
      onPlay={(e) => {
        const video = e.currentTarget
        if (previewLocked && video.currentTime >= previewSeconds) {
          video.currentTime = 0
        }
      }}
    />
  )
}

export function MediaVideoList({
  albumKey,
  emptyMessage = 'วิดีโอจะเปิดให้ชมเร็ว ๆ นี้',
  unlockAt,
  previewSeconds = 45,
  variant = 'default',
  companionLink,
}: MediaVideoListProps) {
  const { items, loading, error, hasMore, loadMore, loadingMore, enabled, demoMode } =
    useMediaAlbum(albumKey, 10)
  const { isUnlocked, remaining } = useMediaUnlock(unlockAt)
  const previewLocked = Boolean(unlockAt) && !isUnlocked
  const allowFullscreen = !previewLocked

  const [active, setActive] = useState<MediaListItem | null>(null)
  const compact = variant === 'compact'

  if (!enabled) {
    return <p className="coming-soon">{emptyMessage}</p>
  }

  if (loading && items.length === 0) {
    return <p className="status">กำลังโหลดวิดีโอ…</p>
  }

  if (error && items.length === 0) {
    return <p className="status error">โหลดวิดีโอไม่สำเร็จ</p>
  }

  if (items.length === 0) {
    return <p className="coming-soon">{emptyMessage}</p>
  }

  const visibleItems = compact ? items.slice(0, 1) : items
  const activeIndex = active ? items.findIndex((item) => item.id === active.id) : -1
  const openIndex = activeIndex >= 0 ? activeIndex : null

  return (
    <div className={`media-video-list${compact ? ' media-video-list--compact' : ''}`}>
      {demoMode ? (
        <p className="hint media-demo-banner" role="status">
          ตัวอย่างวิดีโอชั่วคราว — ตั้ง Drive แล้วจะแทนที่ด้วยไฟล์จริง
        </p>
      ) : null}
      {previewLocked ? (
        <div className="media-video-preview-lock" role="status">
          <p className="media-video-preview-lock-title">ตัวอย่าง {previewSeconds} วินาที</p>
          <p className="media-video-preview-lock-detail">
            ชมเต็มได้ 20 ธ.ค. 2026 เวลา 20:00 น.
          </p>
          {remaining ? (
            <p className="media-video-preview-lock-countdown">
              อีก {formatUnlockCountdown(remaining)}
            </p>
          ) : null}
        </div>
      ) : null}
      {visibleItems.map((item) => (
        <article key={item.id} className="media-video-card">
          <PreviewVideoPlayer
            src={item.viewUrl}
            previewSeconds={previewSeconds}
            previewLocked={previewLocked}
          />
          {!compact && !previewLocked ? <p className="media-video-name">{item.name}</p> : null}
          {allowFullscreen ? (
            <div
              className={
                compact && companionLink ? 'media-video-action-row' : 'stack-actions stack-actions--inline'
              }
            >
              <button type="button" className="action primary" onClick={() => setActive(item)}>
                ขยายเต็มจอ
              </button>
              {compact && companionLink ? (
                <Link className="action" to={companionLink.to}>
                  {companionLink.label}
                </Link>
              ) : null}
            </div>
          ) : null}
        </article>
      ))}
      {!compact && hasMore ? (
        <button type="button" className="action album-load-more" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'กำลังโหลด…' : 'โหลดวิดีโอเพิ่ม'}
        </button>
      ) : null}
      {allowFullscreen ? (
        <MediaLightbox
          items={items}
          index={openIndex}
          canPrev={openIndex != null && openIndex > 0}
          canNext={openIndex != null && (openIndex < items.length - 1 || hasMore)}
          loadingMore={loadingMore}
          allowDownload={false}
          onPrev={() => {
            if (openIndex != null && openIndex > 0) setActive(items[openIndex - 1])
          }}
          onNext={() => {
            if (openIndex == null) return
            if (openIndex < items.length - 1) {
              setActive(items[openIndex + 1])
              return
            }
            if (hasMore && !loadingMore) loadMore()
          }}
          onClose={() => setActive(null)}
        />
      ) : null}
    </div>
  )
}