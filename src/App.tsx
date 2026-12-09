import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { guestQueryParam } from './lib/guestCode'
import { HomePage } from './pages/HomePage'
import { PhotosPage } from './pages/PhotosPage'
import { PreWeddingPage } from './pages/PreWeddingPage'
import { InvitationPage } from './pages/InvitationPage'
import { VdoPresentPage } from './pages/VdoPresentPage'
import { WeddingDayPhotosPage } from './pages/WeddingDayPhotosPage'
import { SchedulePage } from './pages/SchedulePage'
import { SeatPage } from './pages/SeatPage'
import { SettingsPage } from './pages/SettingsPage'
import { VideoPage } from './pages/VideoPage'
import './App.css'

/** QR บนการ์ด: https://.../?g=ICE0284 → ไปหน้าโต๊ะพร้อมเมนูครบ */
function QrRedirect() {
  const code = guestQueryParam()
  if (!code) return <HomePage />
  return <Navigate to={`/seat?g=${encodeURIComponent(code)}`} replace />
}

function AppRoutes() {
  const location = useLocation()
  const isRootWithGuest =
    location.pathname === '/' && (location.search.includes('g=') || location.search.includes('guest='))

  return (
    <Routes>
      <Route path="/" element={isRootWithGuest ? <QrRedirect /> : <HomePage />} />
      <Route path="/pre-wedding" element={<PreWeddingPage />} />
      <Route path="/wedding-day-photos" element={<WeddingDayPhotosPage />} />
      <Route path="/our-story" element={<VdoPresentPage />} />
      <Route path="/vdo-present" element={<Navigate to="/our-story" replace />} />
      <Route path="/invitation" element={<InvitationPage />} />
      <Route path="/video" element={<VideoPage />} />
      <Route path="/photos" element={<PhotosPage />} />
      <Route path="/backdrop" element={<Navigate to="/wedding-day-photos" replace />} />
      <Route path="/schedule" element={<SchedulePage />} />
      <Route path="/seat" element={<SeatPage />} />
      <Route path="/share" element={<Navigate to="/" replace />} />
      <Route path="/blessing" element={<Navigate to="/" replace />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/team/upload" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

const routerBase = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={routerBase === '' ? undefined : routerBase}>
      <AppRoutes />
    </BrowserRouter>
  )
}
