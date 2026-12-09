import type { Bucket } from '@google-cloud/storage'
import { albumPrefix } from './gcsMedia'
import {
  isSectionId,
  isWeddingDaySectionId,
  PREWEDDING,
  readAlbumIndex,
  WEDDING_DAY,
} from './preweddingAlbums'
import { type TeamAlbum, TEAM_ALBUMS } from './teamAccess'

export function safeTeamFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? 'upload'
  const cleaned = base.replace(/[^\w.\-]+/g, '_').slice(0, 80)
  return cleaned || 'upload'
}

export async function resolveTeamObjectName(
  bucket: Bucket,
  album: TeamAlbum,
  fileName: string,
  section: string,
): Promise<{ objectName: string } | { error: string }> {
  let objectName = `${albumPrefix(album)}${Date.now()}-${safeTeamFileName(fileName)}`
  if (album === PREWEDDING && section) {
    if (!isSectionId(section)) return { error: 'invalid_section' }
    const { albums } = await readAlbumIndex(bucket)
    if (!albums.some((item) => item.id === section)) return { error: 'invalid_section' }
    objectName = `${PREWEDDING}/${section}/${Date.now()}-${safeTeamFileName(fileName)}`
  } else if (album === WEDDING_DAY) {
    if (!section || !isWeddingDaySectionId(section)) return { error: 'invalid_section' }
    objectName = `${WEDDING_DAY}/${section}/${Date.now()}-${safeTeamFileName(fileName)}`
  }
  return { objectName }
}

export function validateTeamMime(album: TeamAlbum, fileMime: string): boolean {
  const kind = TEAM_ALBUMS[album].kind
  return kind === 'video' ? fileMime.startsWith('video/') : fileMime.startsWith('image/')
}