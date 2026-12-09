import { randomBytes } from 'crypto'
import type { Bucket, File } from '@google-cloud/storage'
import { mimeOf, signedReadUrl } from './gcsMedia'

export const PREWEDDING = 'prewedding'
export const WEDDING_DAY = 'wedding-day'
export const ALBUM_INDEX = 'prewedding/_albums.json'
export const UNSORTED_ID = 'unsorted'

export const WEDDING_DAY_SECTIONS = [
  { id: 'couple', title: 'ภาพคู่บ่าวสาว' },
  { id: 'atmosphere', title: 'บรรยากาศภายในงาน' },
] as const

export function isWeddingDaySectionId(value: string): boolean {
  return WEDDING_DAY_SECTIONS.some((item) => item.id === value)
}

const ID_RE = /^[a-f0-9]{12}$/

export type StoredAlbum = {
  id: string
  title: string
  createdAt: string
}

export type SectionSummary = {
  id: string
  title: string
  count: number
  coverUrl: string | null
}

export function isSectionId(value: string): boolean {
  return ID_RE.test(value)
}

export function cleanTitle(value: string): string | null {
  const title = value.replace(/\s+/g, ' ').trim()
  if (!title || title.length > 40) return null
  if (/[\u0000-\u001f]/.test(title)) return null
  return title
}

export function newSectionId(): string {
  return randomBytes(6).toString('hex')
}

function parseAlbums(raw: Buffer): StoredAlbum[] {
  try {
    const data = JSON.parse(raw.toString('utf8')) as { albums?: unknown }
    if (!Array.isArray(data.albums)) return []
    return data.albums.flatMap((item) => {
      if (!item || typeof item !== 'object') return []
      const row = item as { id?: unknown; title?: unknown; createdAt?: unknown }
      if (typeof row.id !== 'string' || !isSectionId(row.id)) return []
      const title = typeof row.title === 'string' ? row.title.trim() : ''
      if (!title) return []
      return [
        {
          id: row.id,
          title: title.slice(0, 40),
          createdAt: typeof row.createdAt === 'string' ? row.createdAt : '',
        },
      ]
    })
  } catch {
    return []
  }
}

export async function readAlbumIndex(
  bucket: Bucket,
): Promise<{ albums: StoredAlbum[]; generation: number }> {
  const file = bucket.file(ALBUM_INDEX)
  const [exists] = await file.exists()
  if (!exists) return { albums: [], generation: 0 }
  const [buf] = await file.download()
  const [meta] = await file.getMetadata()
  const generation = Number(meta.generation ?? 0)
  return {
    albums: parseAlbums(buf),
    generation: Number.isFinite(generation) ? generation : 0,
  }
}

export async function writeAlbumIndex(
  bucket: Bucket,
  albums: StoredAlbum[],
  generation: number,
): Promise<void> {
  await bucket.file(ALBUM_INDEX).save(JSON.stringify({ albums }), {
    contentType: 'application/json',
    resumable: false,
    metadata: { cacheControl: 'no-store' },
    preconditionOpts: { ifGenerationMatch: generation },
  })
}

export async function createStoredAlbum(bucket: Bucket, title: string): Promise<StoredAlbum> {
  const cleaned = cleanTitle(title)
  if (!cleaned) throw new Error('invalid_title')

  for (let attempt = 0; attempt < 3; attempt++) {
    const { albums, generation } = await readAlbumIndex(bucket)
    const duplicate = albums.some(
      (album) => album.title.toLocaleLowerCase() === cleaned.toLocaleLowerCase(),
    )
    if (duplicate) throw new Error('title_exists')
    const created: StoredAlbum = {
      id: newSectionId(),
      title: cleaned,
      createdAt: new Date().toISOString(),
    }
    try {
      await writeAlbumIndex(bucket, [...albums, created], generation)
      return created
    } catch (err) {
      const code = (err as { code?: number }).code
      if (code === 412 && attempt < 2) continue
      throw err
    }
  }
  throw new Error('album_conflict')
}

function sectionOfPrefixedObject(
  name: string,
  prefix: string,
  validateId: (id: string) => boolean,
): string | null {
  if (!name.startsWith(`${prefix}/`) || name.endsWith('/')) return null
  const rest = name.slice(prefix.length + 1)
  if (!rest || rest.startsWith('_')) return null
  const slash = rest.indexOf('/')
  if (slash === -1) return UNSORTED_ID
  const id = rest.slice(0, slash)
  const file = rest.slice(slash + 1)
  if (!validateId(id) || !file || file.includes('/')) return null
  return id
}

/** `unsorted` = ไฟล์ตรง ๆ ในอัลบั้ม — อัลบั้มที่ตั้งชื่ออยู่ชั้นถัดไป */
export function sectionOfObject(name: string): string | null {
  if (name === ALBUM_INDEX) return null
  if (name.startsWith(`${WEDDING_DAY}/`)) {
    return sectionOfPrefixedObject(name, WEDDING_DAY, isWeddingDaySectionId)
  }
  if (!name.startsWith(`${PREWEDDING}/`)) return null
  return sectionOfPrefixedObject(name, PREWEDDING, isSectionId)
}

export function objectInSection(name: string, section: string): boolean {
  return sectionOfObject(name) === section
}

export async function listPreweddingFiles(bucket: Bucket): Promise<File[]> {
  const [files] = await bucket.getFiles({ prefix: `${PREWEDDING}/` })
  return files.filter((file) => sectionOfObject(file.name) !== null)
}

export async function listWeddingDayFiles(bucket: Bucket): Promise<File[]> {
  const [files] = await bucket.getFiles({ prefix: `${WEDDING_DAY}/` })
  return files.filter((file) => sectionOfObject(file.name) !== null)
}

export async function summarizeSections(bucket: Bucket): Promise<SectionSummary[]> {
  const { albums } = await readAlbumIndex(bucket)
  const files = await listPreweddingFiles(bucket)
  const groups = new Map<string, { count: number; cover: File | null; time: number }>()

  for (const album of albums) {
    groups.set(album.id, { count: 0, cover: null, time: 0 })
  }

  for (const file of files) {
    if (!mimeOf(file).startsWith('image/')) continue
    const section = sectionOfObject(file.name)
    if (!section) continue
    const row = groups.get(section) ?? { count: 0, cover: null, time: 0 }
    row.count += 1
    const time = Date.parse(String(file.metadata.updated ?? '')) || 0
    if (!row.cover || time >= row.time) {
      row.cover = file
      row.time = time
    }
    groups.set(section, row)
  }

  const coverUrl = async (file: File | null) => (file ? signedReadUrl(file, 'inline') : null)
  const sections: SectionSummary[] = []
  const unsorted = groups.get(UNSORTED_ID)
  if (unsorted && unsorted.count > 0) {
    sections.push({
      id: UNSORTED_ID,
      title: 'ยังไม่จัด',
      count: unsorted.count,
      coverUrl: await coverUrl(unsorted.cover),
    })
  }

  const named = await Promise.all(
    albums.map(async (album) => {
      const row = groups.get(album.id) ?? { count: 0, cover: null, time: 0 }
      return {
        id: album.id,
        title: album.title,
        count: row.count,
        coverUrl: await coverUrl(row.cover),
      }
    }),
  )
  sections.push(...named)

  const known = new Set([UNSORTED_ID, ...albums.map((album) => album.id)])
  const orphans = await Promise.all(
    [...groups.entries()]
      .filter(([id, row]) => !known.has(id) && row.count > 0)
      .map(async ([id, row]) => ({
        id,
        title: id,
        count: row.count,
        coverUrl: await coverUrl(row.cover),
      })),
  )
  sections.push(...orphans)
  return sections
}

export async function summarizeWeddingDaySections(bucket: Bucket): Promise<SectionSummary[]> {
  const files = await listWeddingDayFiles(bucket)
  const groups = new Map<string, { count: number; cover: File | null; time: number }>()

  for (const section of WEDDING_DAY_SECTIONS) {
    groups.set(section.id, { count: 0, cover: null, time: 0 })
  }

  for (const file of files) {
    if (!mimeOf(file).startsWith('image/')) continue
    const section = sectionOfObject(file.name)
    if (!section || section === UNSORTED_ID) continue
    const row = groups.get(section) ?? { count: 0, cover: null, time: 0 }
    row.count += 1
    const time = Date.parse(String(file.metadata.updated ?? '')) || 0
    if (!row.cover || time >= row.time) {
      row.cover = file
      row.time = time
    }
    groups.set(section, row)
  }

  const coverUrl = async (file: File | null) => (file ? signedReadUrl(file, 'inline') : null)
  return Promise.all(
    WEDDING_DAY_SECTIONS.map(async (section) => {
      const row = groups.get(section.id) ?? { count: 0, cover: null, time: 0 }
      return {
        id: section.id,
        title: section.title,
        count: row.count,
        coverUrl: await coverUrl(row.cover),
      }
    }),
  )
}
