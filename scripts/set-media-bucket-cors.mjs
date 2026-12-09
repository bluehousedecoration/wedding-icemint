/**
 * ตั้ง CORS ถัง media ให้เบราว์เซอร์อัปโหลดวิดีโอตรง GCS ได้
 * ใช้: npm run media:set-cors
 */
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { mergeEnvPaths, resolveFromRoot } from './lib/loadEnvFile.mjs'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const fnRequire = createRequire(path.join(root, 'functions', 'package.json'))
const { Storage } = fnRequire('@google-cloud/storage')

const env = mergeEnvPaths(path.join(root, '.env'), path.join(root, 'functions', '.env'))

function loadCreds() {
  const fileRel = env.GOOGLE_SERVICE_ACCOUNT_JSON_FILE?.trim()
  if (fileRel) {
    const rel = fileRel.replace(/^\.\.\//, '')
    const abs = resolveFromRoot(root, rel)
    if (existsSync(abs)) return JSON.parse(readFileSync(abs, 'utf8'))
  }
  if (env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim()) {
    return JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON)
  }
  throw new Error('ใส่ GOOGLE_SERVICE_ACCOUNT_JSON_FILE ใน functions/.env')
}

const projectId =
  env.VITE_FIREBASE_PROJECT_ID?.trim() ||
  env.GCP_PROJECT_ID?.trim() ||
  env.FIREBASE_PROJECT_ID?.trim() ||
  'ice-mint-wedding'

const defaultOrigins = [
  'https://icemintwedding20dec26.com',
  'https://www.icemintwedding20dec26.com',
  'https://bluehousedecoration.github.io',
  `https://asia-southeast1-${projectId}.cloudfunctions.net`,
  'http://127.0.0.1:5173',
  'http://localhost:5173',
]

const origins = env.ALLOWED_ORIGINS?.split(',').map((s) => s.trim()).filter(Boolean).length
  ? [...new Set([...env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean), ...defaultOrigins])]
  : defaultOrigins

const cors = [
  {
    origin: origins,
    method: ['GET', 'HEAD', 'PUT', 'OPTIONS'],
    responseHeader: ['Content-Type', 'x-goog-content-length-range'],
    maxAgeSeconds: 3600,
  },
]

const creds = loadCreds()
const bucketName = env.MEDIA_BUCKET?.trim() || 'ice-mint-wedding-media'
const storage = new Storage({ credentials: creds, projectId: creds.project_id })
await storage.bucket(bucketName).setCorsConfiguration(cors)
console.log('CORS set on', bucketName, 'origins:', origins.join(', '))