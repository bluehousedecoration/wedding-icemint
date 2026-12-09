import type { Bucket } from '@google-cloud/storage'

const CHUNK_ROOT = '_chunks'

export function chunkPartPath(objectName: string, index: number): string {
  const safe = objectName.replace(/\//g, '__')
  return `${CHUNK_ROOT}/${safe}/${String(index).padStart(5, '0')}`
}

export function chunkPrefix(objectName: string): string {
  const safe = objectName.replace(/\//g, '__')
  return `${CHUNK_ROOT}/${safe}/`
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

  await bucket.combine(chunkFiles, dest)

  await Promise.all(chunkFiles.map((part) => part.delete().catch(() => undefined)))
  return true
}