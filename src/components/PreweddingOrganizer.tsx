import { useCallback, useEffect, useState } from 'react'
import {
  createMediaSection,
  deleteMediaFiles,
  fetchMediaList,
  fetchMediaSections,
  isMediaApiConfigured,
  moveMediaFiles,
  setMediaSectionCover,
  type MediaListItem,
  type MediaSection,
} from '../config/mediaApi'

function statusText(code: string): string {
  if (code === 'title_exists') return 'มีอัลบั้มชื่อนี้อยู่แล้ว'
  if (code === 'invalid_title') return 'ตั้งชื่ออัลบั้ม 1–40 ตัวอักษร'
  if (code === 'invalid_section') return 'เลือกอัลบั้มที่จะย้ายเข้า'
  if (code === 'invalid_cover') return 'เลือกรูปในอัลบั้มนี้เท่านั้น'
  if (code === 'invalid_files') return 'เลือกรูปไม่เกิน 40 รูปต่อครั้ง'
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

  const [coverSection, setCoverSection] = useState('')
  const [coverItems, setCoverItems] = useState<MediaListItem[]>([])
  const [coverPage, setCoverPage] = useState(1)
  const [coverHasMore, setCoverHasMore] = useState(false)
  const [coverLoading, setCoverLoading] = useState(false)

  const [deleteSection, setDeleteSection] = useState('unsorted')
  const [deleteItems, setDeleteItems] = useState<MediaListItem[]>([])
  const [deletePage, setDeletePage] = useState(1)
  const [deleteHasMore, setDeleteHasMore] = useState(false)
  const [deleteSelected, setDeleteSelected] = useState<string[]>([])
  const [deleteLoading, setDeleteLoading] = useState(false)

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
      setCoverSection((current) => {
        if (current && nextSections.some((item) => item.id === current && item.id !== 'unsorted')) {
          return current
        }
        return nextSections.find((item) => item.id !== 'unsorted')?.id ?? ''
      })
    } catch (err) {
      setMessage(statusText(err instanceof Error ? err.message : ''))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadCoverPhotos = useCallback(async (sectionId: string, nextPage: number, append: boolean) => {
    if (!sectionId) return
    setCoverLoading(true)
    try {
      const list = await fetchMediaList('prewedding', nextPage, 24, sectionId)
      setCoverItems((prev) => (append ? [...prev, ...list.items] : list.items))
      setCoverHasMore(list.hasMore)
      setCoverPage(nextPage)
    } catch (err) {
      setMessage(statusText(err instanceof Error ? err.message : ''))
    } finally {
      setCoverLoading(false)
    }
  }, [])

  const loadDeletePhotos = useCallback(async (sectionId: string, nextPage: number, append: boolean) => {
    setDeleteLoading(true)
    try {
      const list = await fetchMediaList('prewedding', nextPage, 24, sectionId)
      setDeleteItems((prev) => (append ? [...prev, ...list.items] : list.items))
      setDeleteHasMore(list.hasMore)
      setDeletePage(nextPage)
    } catch (err) {
      setMessage(statusText(err instanceof Error ? err.message : ''))
    } finally {
      setDeleteLoading(false)
    }
  }, [])

  const refreshAll = useCallback(async () => {
    await load(1, false)
    if (coverSection) await loadCoverPhotos(coverSection, 1, false)
    await loadDeletePhotos(deleteSection, 1, false)
  }, [load, loadCoverPhotos, coverSection, loadDeletePhotos, deleteSection])

  useEffect(() => {
    void load(1, false)
  }, [load])

  useEffect(() => {
    if (!coverSection) {
      setCoverItems([])
      return
    }
    void loadCoverPhotos(coverSection, 1, false)
  }, [coverSection, loadCoverPhotos])

  useEffect(() => {
    setDeleteSelected([])
    void loadDeletePhotos(deleteSection, 1, false)
  }, [deleteSection, loadDeletePhotos])

  const named = sections.filter((item) => item.id !== 'unsorted')
  const deleteOptions = sections.some((item) => item.id === 'unsorted')
    ? sections
    : [{ id: 'unsorted', title: 'ยังไม่จัด', count: 0, coverUrl: null }, ...sections]
  const deleteSectionMeta =
    sections.find((item) => item.id === deleteSection) ?? {
      id: deleteSection,
      title: deleteSection === 'unsorted' ? 'ยังไม่จัด' : deleteSection,
      count: 0,
      coverUrl: null,
    }
  const coverMeta = named.find((item) => item.id === coverSection) ?? null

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
      setCoverSection(created.id)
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
      if (coverSection === target) {
        await loadCoverPhotos(coverSection, 1, false)
      }
    } catch (err) {
      setMessage(statusText(err instanceof Error ? err.message : ''))
    } finally {
      setBusy(false)
    }
  }

  async function pickCover(fileId: string) {
    if (!coverSection || busy) return
    setBusy(true)
    setMessage('')
    try {
      const updated = await setMediaSectionCover(coverSection, fileId)
      setSections((current) =>
        current.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
      )
      setMessage(`ตั้งปกอัลบั้ม ${updated.title} แล้ว`)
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

  function toggleDelete(id: string) {
    setDeleteSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  async function deleteChosen(fileIds: string[], label: string) {
    if (!fileIds.length || busy) return
    if (
      !window.confirm(
        `ลบรูปที่เลือก ${fileIds.length.toLocaleString('th-TH')} รูปจาก “${label}” ถาวร — กู้คืนไม่ได้`,
      )
    ) {
      return
    }
    setBusy(true)
    setMessage('')
    const toDelete = [...fileIds]
    try {
      let deleted = 0
      const ids = [...toDelete]
      while (ids.length) {
        deleted += await deleteMediaFiles(ids.splice(0, 40))
      }
      setSelected((current) => current.filter((id) => !toDelete.includes(id)))
      setDeleteSelected([])
      setMessage(`ลบแล้ว ${deleted.toLocaleString('th-TH')} รูป`)
      await refreshAll()
    } catch (err) {
      setMessage(statusText(err instanceof Error ? err.message : ''))
    } finally {
      setBusy(false)
    }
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
            <li key={item.id} className="organizer-album-row">
              {item.coverUrl ? (
                <img className="organizer-album-thumb" src={item.coverUrl} alt="" />
              ) : (
                <span className="organizer-album-thumb organizer-album-thumb-empty" />
              )}
              <span>
                {item.title} · {item.count.toLocaleString('th-TH')} รูป
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="gallery-caption">ยังไม่มีอัลบั้มที่ตั้งชื่อ</p>
      )}

      {named.length > 0 ? (
        <div className="organizer-cover-block">
          <h3 className="organizer-subheading">ปกอัลบั้ม</h3>
          <p className="gallery-caption">แตะรูปในอัลบั้มเพื่อกำหนดภาพหน้าปกที่แขกเห็น — ถ้าไม่เลือก จะใช้รูปล่าสุดในอัลบั้ม</p>
          <label className="field-label" htmlFor="cover-section">
            อัลบั้ม
          </label>
          <select
            id="cover-section"
            className="field-input"
            value={coverSection}
            onChange={(event) => setCoverSection(event.target.value)}
          >
            {named.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
          {coverMeta && coverMeta.count === 0 ? (
            <p className="coming-soon">ยังไม่มีรูปในอัลบั้มนี้ — ย้ายรูปเข้าก่อน</p>
          ) : null}
          {coverMeta && coverMeta.count > 0 && coverLoading && coverItems.length === 0 ? (
            <p className="status">กำลังโหลดรูปในอัลบั้ม…</p>
          ) : null}
          {coverItems.length > 0 ? (
            <ul className="organize-grid">
              {coverItems.map((item) => {
                const isCover = coverMeta?.coverId === item.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`organize-pick${isCover ? ' is-cover' : ''}`}
                      aria-pressed={isCover}
                      aria-label={isCover ? 'ปกปัจจุบัน' : 'ตั้งเป็นปกอัลบั้ม'}
                      disabled={busy}
                      onClick={() => void pickCover(item.id)}
                    >
                      <img src={item.thumbUrl} alt="" />
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : null}
          {coverHasMore ? (
            <button
              type="button"
              className="action album-load-more"
              disabled={coverLoading}
              onClick={() => void loadCoverPhotos(coverSection, coverPage + 1, true)}
            >
              {coverLoading ? 'กำลังโหลด…' : 'โหลดรูปเพิ่ม'}
            </button>
          ) : null}
        </div>
      ) : null}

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

      <div className="organizer-toolbar organizer-toolbar--triple">
        <button
          type="button"
          className="action primary"
          disabled={busy || selected.length === 0 || !target}
          onClick={() => void moveSelected()}
        >
          ย้าย {selected.length.toLocaleString('th-TH')} รูป
        </button>
        <button
          type="button"
          className="action action--danger"
          disabled={busy || selected.length === 0}
          onClick={() => void deleteChosen(selected, 'ยังไม่จัด')}
        >
          ลบที่เลือก
        </button>
      </div>

      <div className="organizer-cover-block organizer-delete-block">
        <h3 className="organizer-subheading">ลบรูปในอัลบั้ม</h3>
        <p className="gallery-caption">เลือกอัลบั้ม แล้วเลือกรูปที่ต้องการลบถาวรจากเว็บ (รวมถังเก็บ)</p>
        <label className="field-label" htmlFor="delete-section">
          อัลบั้ม
        </label>
        <select
          id="delete-section"
          className="field-input"
          value={deleteSection}
          onChange={(event) => setDeleteSection(event.target.value)}
        >
          {deleteOptions
            .filter((item) => item.count > 0 || item.id === 'unsorted')
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.id === 'unsorted' ? 'ยังไม่จัด' : item.title}
                {item.count > 0 ? ` (${item.count.toLocaleString('th-TH')})` : ''}
              </option>
            ))}
        </select>
        <div className="organizer-toolbar">
          <button
            type="button"
            className="action"
            disabled={deleteItems.length === 0}
            onClick={() => setDeleteSelected(deleteItems.map((item) => item.id))}
          >
            เลือกหน้านี้
          </button>
          <button
            type="button"
            className="action"
            disabled={deleteSelected.length === 0}
            onClick={() => setDeleteSelected([])}
          >
            ยกเลิกที่เลือก
          </button>
        </div>
        {deleteLoading && deleteItems.length === 0 ? (
          <p className="status">กำลังโหลดรูป…</p>
        ) : null}
        {!deleteLoading && deleteItems.length === 0 ? (
          <p className="coming-soon">ไม่มีรูปในอัลบั้มนี้</p>
        ) : null}
        {deleteItems.length > 0 ? (
          <ul className="organize-grid">
            {deleteItems.map((item) => {
              const on = deleteSelected.includes(item.id)
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`organize-pick${on ? ' is-delete-on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggleDelete(item.id)}
                  >
                    <img src={item.thumbUrl} alt="" />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
        {deleteHasMore ? (
          <button
            type="button"
            className="action album-load-more"
            disabled={deleteLoading}
            onClick={() => void loadDeletePhotos(deleteSection, deletePage + 1, true)}
          >
            {deleteLoading ? 'กำลังโหลด…' : 'โหลดรูปเพิ่ม'}
          </button>
        ) : null}
        <button
          type="button"
          className="action action--danger"
          disabled={busy || deleteSelected.length === 0}
          onClick={() => void deleteChosen(deleteSelected, deleteSectionMeta.title)}
        >
          ลบ {deleteSelected.length.toLocaleString('th-TH')} รูปที่เลือก
        </button>
      </div>

      {message ? <p className="gallery-caption">{message}</p> : null}
    </section>
  )
}