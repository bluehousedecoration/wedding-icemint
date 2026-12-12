import type { Bucket, File } from '@google-cloud/storage'

const CHUNK_ROOT = '_chunks'
const COMPOSE_ROOT = '_compose'
/** GCS รวมได้ไม่เกิน 32 วัตถุต่อครั้ง */
const GCS_COMPOSE_LIMIT = 32

export function chunkPartPath(objectName: string, index: number): string {
  const safe = objectName.replace(/\//g, '__')
  return `${CHUNK_ROOT}/${safe}/${String(index).padStart(5, '0')}`
}

export function chunkPrefix(objectName: string): string {
  const safe = objectName.replace(/\//g, '__')
  return `${CHUNK_ROOT}/${safe}/`
}

function composeTempPath(objectName: string, offset: number): string {
  const safe = objectName.replace(/\//g, '__')
  return `${COMPOSE_ROOT}/${safe}/${String(offset).padStart(5, '0')}`
}

async function writeComposed(bucket: Bucket, sources: File[], destination: File): Promise<void> {
  if (sources.length === 1) {
    await sources[0].copy(destination)
    return
  }
  await bucket.combine(sources, destination)
}

/** รวมทีละไม่เกิน 32 ชิ้น จนเหลือไฟล์เดียว */
async function composeInto(bucket: Bucket, sources: File[], destination: File): Promise<void> {
  if (sources.length === 0) throw new Error('no_chunks')
  if (sources.length <= GCS_COMPOSE_LIMIT) {
    await writeComposed(bucket, sources, destination)
    return
  }

  const intermediates: File[] = []
  try {
    for (let offset = 0; offset < sources.length; offset += GCS_COMPOSE_LIMIT) {
      const batch = sources.slice(offset, offset + GCS_COMPOSE_LIMIT)
      const temp = bucket.file(composeTempPath(destination.name, offset))
      const [tempExists] = await temp.exists()
      if (tempExists) await temp.delete()
      await writeComposed(bucket, batch, temp)
      intermediates.push(temp)
    }
    await composeInto(bucket, intermediates, destination)
  } finally {
    await Promise.all(intermediates.map((part) => part.delete().catch(() => undefined)))
  }
}

export async function assembleChunks(bucket: Bucket, objectName: string): Promise<boolean> {
  const prefix = chunkPrefix(objectName)
  const [parts] = await bucket.getFiles({ prefix })
  const chunkFiles = parts.filter((f) => f.name && !f.name.endsWith('/'))
  if (chunkFiles.length === 0) return false

  chunkFiles.sort((a, b) => a.name.localeCompare(b.name))

  const dest = bucket.file(objectName)
  const [destExists] = await dest.exists()
  if (destExists) await dest.delete()

  await composeInto(bucket, chunkFiles, dest)

  await Promise.all(chunkFiles.map((part) => part.delete().catch(() => undefined)))
  return true
}