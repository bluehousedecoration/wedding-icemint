import { useEffect, useState } from 'react'

type Remaining = {
  days: number
  hours: number
  minutes: number
  seconds: number
}

function parseUnlock(unlockAt: string): number | null {
  const ms = new Date(unlockAt).getTime()
  return Number.isNaN(ms) ? null : ms
}

function getRemaining(msUntil: number): Remaining {
  const days = Math.floor(msUntil / (1000 * 60 * 60 * 24))
  const hours = Math.floor((msUntil / (1000 * 60 * 60)) % 24)
  const minutes = Math.floor((msUntil / (1000 * 60)) % 60)
  const seconds = Math.floor((msUntil / 1000) % 60)
  return { days, hours, minutes, seconds }
}

export function useMediaUnlock(unlockAt?: string) {
  const targetMs = unlockAt?.trim() ? parseUnlock(unlockAt.trim()) : null

  const [isUnlocked, setIsUnlocked] = useState(() => {
    if (targetMs == null) return true
    return Date.now() >= targetMs
  })

  const [remaining, setRemaining] = useState<Remaining | null>(() => {
    if (targetMs == null || Date.now() >= targetMs) return null
    return getRemaining(targetMs - Date.now())
  })

  useEffect(() => {
    if (targetMs == null) {
      setIsUnlocked(true)
      setRemaining(null)
      return
    }

    const tick = () => {
      const diff = targetMs - Date.now()
      if (diff <= 0) {
        setIsUnlocked(true)
        setRemaining(null)
        return
      }
      setIsUnlocked(false)
      setRemaining(getRemaining(diff))
    }

    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [targetMs])

  return { isUnlocked, remaining }
}

export function formatUnlockCountdown(remaining: Remaining): string {
  const parts: string[] = []
  if (remaining.days > 0) parts.push(`${remaining.days} วัน`)
  parts.push(`${remaining.hours} ชม.`)
  parts.push(`${String(remaining.minutes).padStart(2, '0')} นาที`)
  parts.push(`${String(remaining.seconds).padStart(2, '0')} วิ`)
  return parts.join(' ')
}