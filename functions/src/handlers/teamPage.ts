import type { Request, Response } from 'express'
import { isTeamAlbum, TEAM_ALBUMS, TEAM_UPLOAD_TOKEN, teamTokenMatches } from '../teamAccess'

export function handleTeamPage(req: Request, res: Response): void {
  const album = String(req.params.album ?? '')
  const token = String(req.query.k ?? '')
  if (!isTeamAlbum(album) || !teamTokenMatches(token)) {
    res.status(404).type('text/plain').send('not_found')
    return
  }

  const meta = TEAM_ALBUMS[album]
  const title = meta.title
  const isVideo = meta.kind === 'video'
  const albumJson = JSON.stringify(album)
  const tokenJson = JSON.stringify(TEAM_UPLOAD_TOKEN)
  const titleJson = JSON.stringify(title)
  const noun = isVideo ? 'คลิป' : 'รูป'
  const accept = isVideo ? 'video/mp4,video/quicktime,video/webm' : 'image/jpeg,image/png,image/webp'
  const needsPreweddingSection = album === 'prewedding'
  const needsWeddingDaySection = album === 'wedding-day'
  const needsSection = needsPreweddingSection || needsWeddingDaySection
  const hint = isVideo
    ? 'เลือกไฟล์ MP4 แล้วกดส่ง คลิปจะขึ้นในหน้า Pre Wedding ของแขกทันที ไฟล์ละไม่เกิน 80 MB'
    : needsPreweddingSection
      ? 'เลือกอัลบั้ม หรือตั้งชื่ออัลบั้มใหม่ แล้วส่งรูป แขกจะเห็นทีละอัลบั้ม ไฟล์ละไม่เกิน 25 MB'
      : needsWeddingDaySection
        ? 'เลือกหมวดภาพวันงาน แล้วส่งรูป แขกจะเห็นในหน้าภาพวันงาน ไฟล์ละไม่เกิน 25 MB'
        : 'เลือกรูป JPG หรือ PNG แล้วกดส่ง รูปจะขึ้นในหน้าเว็บของแขกทันที อัปโหลดได้หลายรูปต่อครั้ง ไฟล์ละไม่เกิน 25 MB'
  const sectionFields = needsPreweddingSection
    ? `<label class="field" for="section">อัลบั้ม</label>
    <select id="section"></select>
    <label class="field" for="new-album">หรือตั้งชื่ออัลบั้มใหม่</label>
    <input id="new-album" type="text" maxlength="40" placeholder="เช่น ทะเล, ชุดขาว" />`
    : needsWeddingDaySection
      ? `<label class="field" for="section">หมวดภาพ</label>
    <select id="section"></select>`
      : ''

  res.type('html').send(`<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — Ice &amp; Mint</title>
  <style>
    :root { color-scheme: light; }
    body {
      margin: 0; font-family: "Segoe UI", sans-serif; color: #2a4872;
      background: linear-gradient(#fffcf8, #f3ebe3);
    }
    main { max-width: 28rem; margin: 0 auto; padding: 1.5rem 1.15rem 3rem; }
    p { line-height: 1.6; }
    .eyebrow { letter-spacing: 0.18em; text-transform: uppercase; font-size: 0.75rem; color: #82a0c2; }
    h1 { font-weight: 600; font-size: 1.7rem; margin: 0.3rem 0 0.6rem; }
    button, label.pick {
      display: block; width: 100%; box-sizing: border-box; text-align: center;
      border-radius: 999px; padding: 0.9rem 1rem; font: inherit; font-size: 1rem;
    }
    label.pick { background: #2a4872; color: #fffcf8; }
    button { margin-top: 0.8rem; background: #fff; color: #2a4872; border: 1px solid #d7c9bd; }
    button:disabled { opacity: 0.55; }
    input[type="file"] { position: absolute; width: 1px; height: 1px; opacity: 0; }
    select, input[type="text"] {
      width: 100%; box-sizing: border-box; margin: 0.35rem 0 0.8rem;
      padding: 0.75rem 0.9rem; border-radius: 0.75rem; border: 1px solid #d7c9bd;
      font: inherit; color: #2a4872; background: #fff;
    }
    .field { display: block; font-size: 0.85rem; color: #82a0c2; }
    #status { min-height: 1.5rem; }
  </style>
</head>
<body>
  <main>
    <p class="eyebrow">Ice &amp; Mint</p>
    <h1 id="title"></h1>
    <p>${hint}</p>
    <form id="form">
      ${sectionFields}
      <input id="files" type="file" accept="${accept}" multiple />
      <label class="pick" for="files">เลือก${noun}จากเครื่อง</label>
      <p id="picked">ยังไม่ได้เลือก${noun}</p>
      <button id="send" type="submit" disabled>ส่ง${noun}ขึ้นเว็บ</button>
    </form>
    <p id="status" role="status"></p>
  </main>
  <script>
    const album = ${albumJson}
    const token = ${tokenJson}
    const title = ${titleJson}
    const noun = ${JSON.stringify(noun)}
    const needsSection = ${needsSection ? 'true' : 'false'}
    const needsPreweddingSection = ${needsPreweddingSection ? 'true' : 'false'}
    const needsWeddingDaySection = ${needsWeddingDaySection ? 'true' : 'false'}
    document.getElementById('title').textContent = title
    const input = document.getElementById('files')
    const picked = document.getElementById('picked')
    const send = document.getElementById('send')
    const status = document.getElementById('status')
    input.addEventListener('change', () => {
      const n = input.files.length
      picked.textContent = n ? 'เลือกแล้ว ' + n + ' ' + noun : 'ยังไม่ได้เลือก' + noun
      send.disabled = n === 0
      status.textContent = ''
    })
    async function loadSections(selectId) {
      const select = document.getElementById('section')
      const res = await fetch('../media/sections?album=' + encodeURIComponent(album))
      const data = await res.json()
      const all = data.sections || []
      const named = needsPreweddingSection
        ? all.filter((item) => item.id !== 'unsorted')
        : all
      select.innerHTML = ''
      if (!named.length) {
        const empty = document.createElement('option')
        empty.value = ''
        empty.textContent = needsWeddingDaySection
          ? 'ยังไม่มีหมวด — โหลดใหม่'
          : 'ยังไม่มีอัลบั้ม — พิมพ์ชื่อใหม่ด้านล่าง'
        select.appendChild(empty)
      }
      for (const item of named) {
        const option = document.createElement('option')
        option.value = item.id
        option.textContent = item.title + ' (' + item.count + ' รูป)'
        select.appendChild(option)
      }
      if (selectId) select.value = selectId
    }
    function sectionError(code) {
      if (code === 'title_exists') return 'มีอัลบั้มชื่อนี้อยู่แล้ว'
      if (code === 'invalid_title' || code === 'missing_section') return 'เลือกอัลบั้ม หรือตั้งชื่อใหม่'
      return 'สร้างอัลบั้มไม่สำเร็จ (' + code + ')'
    }
    async function ensureSection() {
      if (!needsSection) return ''
      if (needsWeddingDaySection) {
        const selected = document.getElementById('section').value
        if (!selected) throw new Error(sectionError('missing_section'))
        return selected
      }
      const titleInput = document.getElementById('new-album')
      const nextTitle = titleInput.value.trim()
      if (nextTitle) {
        const res = await fetch('../media/sections', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ album, token, title: nextTitle }),
        })
        if (!res.ok) {
          let code = String(res.status)
          try { code = (await res.json()).error || code } catch (e) {}
          throw new Error(sectionError(code))
        }
        const created = await res.json()
        titleInput.value = ''
        await loadSections(created.id)
        return created.id
      }
      const selected = document.getElementById('section').value
      if (!selected) throw new Error(sectionError('missing_section'))
      return selected
    }
    if (needsSection) loadSections('')
    document.getElementById('form').addEventListener('submit', async (event) => {
      event.preventDefault()
      const files = Array.from(input.files || [])
      if (!files.length) return
      send.disabled = true
      let sectionId = ''
      try {
        sectionId = await ensureSection()
      } catch (err) {
        status.textContent = err.message || 'สร้างอัลบั้มไม่สำเร็จ'
        send.disabled = false
        return
      }
      let done = 0
      for (const file of files) {
        status.textContent = 'กำลังส่ง ' + (done + 1) + '/' + files.length + ' …'
        const body = new FormData()
        body.append('album', album)
        body.append('token', token)
        if (sectionId) body.append('section', sectionId)
        body.append('file', file, file.name)
        const res = await fetch('../media/team', { method: 'POST', body })
        if (!res.ok) {
          let code = String(res.status)
          try { code = (await res.json()).error || code } catch (e) {}
          status.textContent = 'ส่งไม่สำเร็จที่ไฟล์ ' + (done + 1) + ' (' + code + ')'
          send.disabled = false
          return
        }
        done += 1
      }
      status.textContent = 'ส่งแล้ว ' + done + ' ' + noun + ' — แขกเห็นบนเว็บได้ทันที'
      input.value = ''
      picked.textContent = 'ยังไม่ได้เลือก' + noun
    })
  </script>
</body>
</html>`)
}
