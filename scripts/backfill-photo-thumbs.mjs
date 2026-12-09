/**
 * สร้างรูปย่อ (.thumb.webp) ให้รูปเดิมในถัง — รันครั้งเดียวหลังอัปเกรด
 * ใช้: node scripts/backfill-photo-thumbs.mjs [--prefix=prewedding/]
 */
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const fnRequire = createRequire(path.join(root, 'functions', 'package.json'))
const { Storage } = fnRequire('@google-cloud/storage')
const sharp = fnRequire('sharp')
const args = process.argv.slice(2)
const prefixArg = args.find((a) => a.startsWith('--prefix='))?.split('=')[1] ?? ''

function loadCreds() {
  const envPath = path.join(root, 'functions', '.env')
  if (!existsSync(envPath)) throw new Error('ไม่พบ functions/.env')
  const text = readFileSync(envPath, 'utf8')
  const fileKey = text.match(/^GOOGLE_SERVICE_ACCOUNT_JSON_FILE=(.+)$/m)?.[1]?.trim()
  if (fileKey) {
    const abs = path.isAbsolute(fileKey) ? fileKey : path.join(root, fileKey.replace(/^\.\.\//, ''))
    return JSON.parse(readFileSync(abs, 'utf8'))
  }
  const inline = text.match(/^GOOGLE_SERVICE_ACCOUNT_JSON=(.+)$/m)?.[1]?.trim()
  if (inline) return JSON.parse(inline)
  throw new Error('ใส่ GOOGLE_SERVICE_ACCOUNT_JSON_FILE ใน functions/.env')
}

function thumbName(objectName) {
  const lastSlash = objectName.lastIndexOf('/')
  const dir = lastSlash >= 0 ? objectName.slice(0, lastSlash + 1) : ''
  const base = lastSlash >= 0 ? objectName.slice(lastSlash + 1) : objectName
  const dot = base.lastIndexOf('.')
  const stem = dot > 0 ? base.slice(0, dot) : base
  return `${dir}${stem}.thumb.webp`
}

const IMAGE = /\.(jpe?g|png|webp|gif)$/i

async function main() {
  const creds = loadCreds()
  const bucketName = process.env.MEDIA_BUCKET?.trim() || 'ice-mint-wedding-media'
  const storage = new Storage({ credentials: creds, projectId: creds.project_id })
  const bucket = storage.bucket(bucketName)
  const prefixes = prefixArg
    ? [prefixArg]
    : ['prewedding/', 'wedding-day/', 'wedding-backdrop/', 'guest-photos/']

  let done = 0
  let skipped = 0
  for (const prefix of prefixes) {
    const [files] = await bucket.getFiles({ prefix })
    for (const file of files) {
      if (!file.name || file.name.endsWith('/') || !IMAGE.test(file.name)) continue
      if (file.name.includes('.thumb.webp')) continue
      const thumb = thumbName(file.name)
      const [exists] = await bucket.file(thumb).exists()
      if (exists) {
        skipped += 1
        continue
      }
      const [buf] = await file.download()
      const out = await sharp(buf, { failOn: 'none' })
        .rotate()
        .resize(640, 640, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer()
        .catch(() => null)
      if (!out) continue
      await bucket.file(thumb).save(out, {
        contentType: 'image/webp',
        resumable: false,
        metadata: { cacheControl: 'public, max-age=31536000, immutable' },
      })
      done += 1
      if (done % 10 === 0) console.log(`สร้างแล้ว ${done} รูป…`)
    }
  }
  console.log(`เสร็จ — สร้างใหม่ ${done} ข้ามที่มีอยู่แล้ว ${skipped}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})