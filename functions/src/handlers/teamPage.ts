import type { Request, Response } from 'express'
import { formatByteLimit, MAX_VIDEO_BYTES } from '../config'
import {
  isTeamAlbum,
  MAX_TEAM_PHOTO_BYTES,
  TEAM_ALBUMS,
  TEAM_UPLOAD_TOKEN,
  teamTokenMatches,
} from '../teamAccess'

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
  const maxPhotoMb = Math.round(MAX_TEAM_PHOTO_BYTES / (1024 * 1024))
  const maxVideoLabel = formatByteLimit(MAX_VIDEO_BYTES)
  const videoLanding = album === 'vdo-wedding-day' ? 'หน้า Our story' : 'หน้า Pre Wedding'
  const hint = isVideo
    ? `เลือกไฟล์ MP4 แล้วกดส่ง (สูงสุด ${maxVideoLabel}) ระบบจะบีบอัดให้เล่นลื่นบนมือถือ (~720p) แล้วขึ้น${videoLanding}`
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
    const isVideoUpload = ${isVideo ? 'true' : 'false'}
    const maxBytes = isVideoUpload ? ${MAX_VIDEO_BYTES} : ${MAX_TEAM_PHOTO_BYTES}
    const maxLabel = ${JSON.stringify(isVideo ? maxVideoLabel : `${maxPhotoMb} MB`)}
  const directThreshold = 20 * 1024 * 1024
    document.getElementById('title').textContent = title
    const input = document.getElementById('files')
    const picked = document.getElementById('picked')
    const send = document.getElementById('send')
    const status = document.getElementById('status')
    function formatMb(bytes) {
      return (bytes / (1024 * 1024)).toFixed(1)
    }
    function uploadError(code, fileBytes) {
      if (code === 'file_too_large') {
        return 'ไฟล์ใหญ่เกิน ' + maxLabel + (fileBytes ? ' (ไฟล์นี้ ~' + formatMb(fileBytes) + ' MB)' : '')
      }
      if (code === 'invalid_mime') return 'ชนิดไฟล์ไม่รองรับ — ใช้ MP4 สำหรับวิดีโอ'
      if (code === 'transcode_failed') return 'บีบอัดวิดีโอไม่สำเร็จ — ลองไฟล์ MP4 อื่นหรือติดต่อเจ้าภาพ'
      if (code === 'invalid_section' || code === 'missing_section') return 'เลือกอัลบั้ม / หมวดก่อนส่ง'
      return 'ส่งไม่สำเร็จ (' + code + ')'
    }
    function usesDirectUpload(file) {
      return !isVideoUpload && file.size > directThreshold
    }
    input.addEventListener('change', () => {
      const files = Array.from(input.files || [])
      const tooBig = files.find((f) => f.size > maxBytes)
      if (tooBig) {
        status.textContent = uploadError('file_too_large', tooBig.size)
        input.value = ''
        picked.textContent = 'ยังไม่ได้เลือก' + noun
        send.disabled = true
        return
      }
      const n = files.length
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
      async function sendDirect(file, section) {
        const prepRes = await fetch('../media/team/prepare', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            album,
            token,
            section: section || '',
            fileName: file.name,
            mime: file.type || (isVideoUpload ? 'video/mp4' : 'image/jpeg'),
            size: file.size,
          }),
        })
        if (!prepRes.ok) {
          let code = String(prepRes.status)
          try { code = (await prepRes.json()).error || code } catch (e) {}
          throw new Error(uploadError(code, file.size))
        }
        const prep = await prepRes.json()
        if (prep.uploadMode === 'chunked') {
          const chunkSize = prep.chunkBytes || (20 * 1024 * 1024)
          const totalChunks = Math.ceil(file.size / chunkSize)
          for (let i = 0; i < totalChunks; i++) {
            const start = i * chunkSize
            const blob = file.slice(start, Math.min(start + chunkSize, file.size))
            const body = new FormData()
            body.append('album', album)
            body.append('token', token)
            body.append('fileId', prep.fileId)
            body.append('chunkIndex', String(i))
            body.append('totalChunks', String(totalChunks))
            body.append('chunk', blob, 'chunk.bin')
            status.textContent =
              'กำลังส่ง… ' + Math.round(((i + blob.size / (file.size || 1)) / totalChunks) * 100) + '%'
            const chunkRes = await fetch('../media/team/chunk', { method: 'POST', body })
            if (!chunkRes.ok) {
              let code = String(chunkRes.status)
              try { code = (await chunkRes.json()).error || code } catch (e) {}
              throw new Error(uploadError(code, file.size))
            }
            status.textContent =
              'กำลังส่ง… ' + Math.round(((i + 1) / totalChunks) * 100) + '%'
          }
        } else {
          await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest()
            xhr.open('PUT', prep.uploadUrl)
            xhr.setRequestHeader('Content-Type', prep.contentType)
            xhr.upload.onprogress = (ev) => {
              if (ev.lengthComputable) {
                status.textContent =
                  'กำลังส่ง… ' + Math.round((ev.loaded / ev.total) * 100) + '%'
              }
            }
            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300) resolve()
              else reject(new Error('อัปโหลดไม่สำเร็จ (' + xhr.status + ')'))
            }
            xhr.onerror = () =>
              reject(
                new Error(
                  'อัปโหลดตรงไม่สำเร็จ (มักเพราะ CORS ถังยังไม่ตั้ง) — วิดีโอใช้โหมดแบ่งชิ้นแล้ว ถ้ายังเห็นข้อความนี้แจ้งเจ้าภาพ',
                ),
              )
            xhr.send(file)
          })
        }
        if (isVideoUpload) {
          status.textContent = file.size > 200 * 1024 * 1024
            ? 'กำลังบีบอัดวิดีโอสำหรับมือถือ… ไฟล์ใหญ่ อาจใช้เวลาหลายนาที อย่าปิดหน้านี้'
            : 'กำลังบีบอัดวิดีโอสำหรับมือถือ… (อาจใช้เวลาสักครู่)'
        }
        const doneRes = await fetch('../media/team/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ album, token, fileId: prep.fileId }),
        })
        if (!doneRes.ok) {
          let code = String(doneRes.status)
          try { code = (await doneRes.json()).error || code } catch (e) {}
          throw new Error(uploadError(code, file.size))
        }
      }
      async function sendMultipart(file, section) {
        if (isVideoUpload) {
          status.textContent = 'กำลังส่งและบีบอัดวิดีโอ…'
        }
        const body = new FormData()
        body.append('album', album)
        body.append('token', token)
        if (section) body.append('section', section)
        body.append('file', file, file.name)
        const res = await fetch('../media/team', { method: 'POST', body })
        if (!res.ok) {
          let code = String(res.status)
          try { code = (await res.json()).error || code } catch (e) {}
          throw new Error(uploadError(code, file.size))
        }
      }
      let done = 0
      for (const file of files) {
        status.textContent = 'กำลังส่ง ' + (done + 1) + '/' + files.length + ' …'
        try {
          if (isVideoUpload || usesDirectUpload(file)) await sendDirect(file, sectionId)
          else await sendMultipart(file, sectionId)
        } catch (err) {
          status.textContent = (err && err.message) || 'ส่งไม่สำเร็จ'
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
