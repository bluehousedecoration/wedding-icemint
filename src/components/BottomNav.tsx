import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'

type NavItem = {
  to: string
  label: string
  end?: boolean
  icon: ReactNode
}

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-8.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconPhotos() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect
        x="4"
        y="6"
        width="16"
        height="14"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="9" cy="11" r="1.5" fill="currentColor" />
      <path
        d="M4 16l4.5-4 3 2.5L14 12l6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconCalendar() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect
        x="4"
        y="5"
        width="16"
        height="16"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M4 10h16M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function IconSeat() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="16" cy="8" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M5 20v-2a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconPreWedding() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 8.5v7l6-3.5-6-3.5Z" fill="currentColor" />
      <path
        d="M6 17h12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconVdoPresent() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect
        x="3"
        y="6"
        width="18"
        height="13"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M10 10.5v5l5-2.5-5-2.5Z" fill="currentColor" />
    </svg>
  )
}

const items: NavItem[] = [
  { to: '/', label: 'หน้าแรก', end: true, icon: <IconHome /> },
  { to: '/pre-wedding', label: 'prewedding', icon: <IconPreWedding /> },
  { to: '/vdo-present', label: 'VDO present', icon: <IconVdoPresent /> },
  { to: '/schedule', label: 'กำหนดการ', icon: <IconCalendar /> },
  { to: '/wedding-day-photos', label: 'ภาพวันงาน', icon: <IconPhotos /> },
  { to: '/seat', label: 'โต๊ะของฉัน', icon: <IconSeat /> },
]

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="เมนูล่าง">
      <div className="bottom-nav-inner">
        {items.map(({ to, label, end, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `bottom-nav-link${isActive ? ' is-active' : ''}`}
          >
            <span className="bottom-nav-icon">{icon}</span>
            <span className="bottom-nav-label">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}