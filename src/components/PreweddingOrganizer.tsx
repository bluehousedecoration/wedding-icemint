import { useCallback, useEffect, useState } from 'react'
import {
  createMediaSection,
  fetchMediaList,
  fetchMediaSections,
  isMediaApiConfigured,
  moveMediaFiles,
  type MediaListItem,
  type MediaSection,
} from '../config/mediaApi'

function statusText(code: string): string {
  if (code === 'title_exists') return 'มีอัลบั้มชื่อนี้อยู่แล้ว'
  if (code === 'invalid_title') return 'ตั้งชื่ออัลบั้ม 1–40 ตัวอักษร'
  if (code === 'invalid_section') return 'เลือกอัลบั้มที่จะย้ายเข้า'
  return 'ทำไม่สำเร็จ — ลองอีกครั้ง'
}

export function PreweddingOrganizer() {
  const [sections, setSections] = useState<MediaSection[]>([])
  const [title, setTitle] = useState('')
  const [target, setTarget] = useState('')
  const [items, setItems] = useState<MediaListItem[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const load = useCallback(async (nextPage: number, append: boolean) => {
    setLoading(true)
    try {
      const [list, nextSections] = await Promise.all([
        fetchMediaList('prewedding', nextPage, 24, 'unsorted'),
        fetchMediaSections('prewedding'),
      ])
      setSections(nextSections)
      setItems((prev) => (append ? [...prev, ...list.items] : list.items))
      setHasMore(list.hasMore)
      setPage(nextPage)
      setTarget((current) => {
        if (current && nextSections.some((item) => item.id === current)) return current
        return nextSections.find((item) => item.id !== 'unsorted')?.id ?? ''
      })
    } catch (err) {
      setMessage(statusText(err instanceof Error ? err.message : ''))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(1, false)
  }, [load])

  const named = sections.filter((item) => item.id !== 'unsorted')

  if (!isMediaApiConfigured()) {
    return (
      <section className="schedule-block organizer" aria-labelledby="organize-heading">
        <h2 id="organize-heading" className="section-heading">
          จัดอัลบั้ม Pre-Wedding
        </h2>
        <p className="coming-soon">เชื่อมอัลบั้มรูปแล้วจึงจัดหมวดได้</p>
      </section>
    )
  }

  async function createAlbum() {
    const next = title.trim()
    if (!next || busy) return
    setBusy(true)
    setMessage('')
    try {
      const created = await createMediaSection(next)
      setTitle('')
      setTarget(created.id)
      setMessage(`สร้างอัลบั้ม ${created.title} แล้ว`)
      await load(1, false)
    } catch (err) {
      setMessage(statusText(err instanceof Error ? err.message : ''))
    } finally {
      setBusy(false)
    }
  }

  async function moveSelected() {
    if (!target || selected.length === 0 || busy) return
    setBusy(true)
    setMessage('')
    try {
      let moved = 0
      const ids = [...selected]
      while (ids.length) {
        moved += await moveMediaFiles(target, ids.splice(0, 40))
      }
      setSelected([])
      setMessage(`ย้ายแล้ว ${moved.toLocaleString('th-TH')} รูป`)
      await load(1, false)
    } catch (err) {
      setMessage(statusText(err instanceof Error ? err.message : ''))
    } finally {
      setBusy(false)
    }
  }

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  return (
    <section className="schedule-block organizer" aria-labelledby="organize-heading">
      <h2 id="organize-heading" className="section-heading">
        จัดอัลบั้ม Pre-Wedding
      </h2>
      <p className="gallery-caption">
        ตั้งชื่ออัลบั้ม แล้วเลือกชุดรูปที่ยังไม่จัดเพื่อย้ายเข้า แขกจะเห็นทีละอัลบั้ม
      </p>

      <label className="field-label" htmlFor="new-album-title">
        ชื่ออัลบั้มใหม่
      </label>
      <input
        id="new-album-title"
        className="field-input"
        value={title}
        maxLength={40}
        placeholder="เช่น ทะเล, ชุดขาว"
        onChange={(event) => setTitle(event.target.value)}
      />
      <button type="button" className="action primary" disabled={busy || !title.trim()} onClick={() => void createAlbum()}>
        สร้างอัลบั้ม
      </button>

      {named.length > 0 ? (
        <ul className="organizer-albums">
          {named.map((item) => (
            <li key={item.id}>
              {item.title} · {item.count.toLocaleString('th-TH')} รูป
            </li>
          ))}
        </ul>
      ) : (
        <p className="gallery-caption">ยังไม่มีอัลบั้มที่ตั้งชื่อ</p>
      )}

      <label className="field-label" htmlFor="move-target">
        ย้ายรูปที่เลือกไปที่
      </label>
      <select
        id="move-target"
        className="field-input"
        value={target}
        onChange={(event) => setTarget(event.target.value)}
        disabled={named.length === 0}
      >
        {named.length === 0 ? <option value="">สร้างอัลบั้มก่อน</option> : null}
        {named.map((item) => (
          <option key={item.id} value={item.id}>
            {item.title}
          </option>
        ))}
      </select>

      <div className="organizer-toolbar">
        <button
          type="button"
          className="action"
          disabled={items.length === 0}
          onClick={() => setSelected(items.map((item) => item.id))}
        >
          เลือกหน้านี้
        </button>
        <button type="button" className="action" disabled={selected.length === 0} onClick={() => setSelected([])}>
          ยกเลิกที่เลือก
        </button>
      </div>

      {loading && items.length === 0 ? <p className="status">กำลังโหลดรูปที่ยังไม่จัด…</p> : null}
      {!loading && items.length === 0 ? (
        <p className="coming-soon">ไม่มีรูปค้างอยู่ในอัลบั้มยังไม่จัด</p>
      ) : null}

      <ul className="organize-grid">
        {items.map((item) => {
          const on = selected.includes(item.id)
          return (
            <li key={item.id}>
              <button
                type="button"
                className={`organize-pick${on ? ' is-on' : ''}`}
                aria-pressed={on}
                onClick={() => toggle(item.id)}
              >
                <img src={item.thumbUrl} alt="" />
              </button>
            </li>
          )
        })}
      </ul>

      {hasMore ? (
        <button
          type="button"
          className="action album-load-more"
          disabled={loading}
          onClick={() => void load(page + 1, true)}
        >
          {loading ? 'กำลังโหลด…' : 'โหลดรูปเพิ่ม'}
        </button>
      ) : null}

      <button
        type="button"
        className="action primary"
        disabled={busy || selected.length === 0 || !target}
        onClick={() => void moveSelected()}
      >
        ย้าย {selected.length.toLocaleString('th-TH')} รูปที่เลือก
      </button>
      {message ? <p className="gallery-caption">{message}</p> : null}
    </section>
  )
}
