/**
 * ลบไฟล์ทั้งหมดใต้ prefix prewedding/ ในถัง GCS (รูป + thumb + _albums.json)
 * ใช้: node scripts/purge-prewedding-media.mjs [--dry-run]
 */
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const fnRequire = createRequire(path.join(root, 'functions', 'package.json'))
const { Storage } = fnRequire('@google-cloud/storage')

const dryRun = process.argv.includes('--dry-run')
const PREFIX = 'prewedding/'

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

async function main() {
  const creds = loadCreds()
  const bucketName = process.env.MEDIA_BUCKET?.trim() || 'ice-mint-wedding-media'
  const storage = new Storage({ credentials: creds, projectId: creds.project_id })
  const bucket = storage.bucket(bucketName)

  const [files] = await bucket.getFiles({ prefix: PREFIX })
  const objects = files.filter((f) => f.name && !f.name.endsWith('/'))

  if (!objects.length) {
    console.log(`ไม่มีไฟล์ใน gs://${bucketName}/${PREFIX}`)
    return
  }

  console.log(
    dryRun
      ? `[dry-run] จะลบ ${objects.length} ไฟล์จาก gs://${bucketName}/${PREFIX}`
      : `กำลังลบ ${objects.length} ไฟล์จาก gs://${bucketName}/${PREFIX}…`,
  )

  if (dryRun) {
    for (const f of objects.slice(0, 20)) console.log(`  ${f.name}`)
    if (objects.length > 20) console.log(`  … และอีก ${objects.length - 20} ไฟล์`)
    return
  }

  const BATCH = 100
  for (let i = 0; i < objects.length; i += BATCH) {
    const chunk = objects.slice(i, i + BATCH)
    await Promise.all(chunk.map((f) => f.delete({ ignoreNotFound: true })))
    console.log(`ลบแล้ว ${Math.min(i + BATCH, objects.length)} / ${objects.length}`)
  }

  console.log('เสร็จ — อัลบั้ม pre-wedding ว่างแล้ว (รวมรายการอัลบั้มย่อย)')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})