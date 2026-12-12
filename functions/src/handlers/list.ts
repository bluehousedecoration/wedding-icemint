import type { Request, Response } from 'express'
import { isShortMoviePreviewOnly, LIST_ALBUM_KEYS, SHORT_MOVIE_ALBUM } from '../config'
import {
  fileMimeFromRow,
  getListedFiles,
  putListedFiles,
  rowMatchesKind,
} from '../albumListCache'
import { albumPrefix, getMediaBucket } from '../gcsMedia'
import { proxyFileUrl } from '../mediaUrls'
import {
  isSectionId,
  isWeddingDaySectionId,
  objectInSection,
  PREWEDDING,
  UNSORTED_ID,
  WEDDING_DAY,
} from '../preweddingAlbums'

function isListAlbum(album: string): album is (typeof LIST_ALBUM_KEYS)[number] {
  return (LIST_ALBUM_KEYS as readonly string[]).includes(album)
}

function wantsVideo(album: string): boolean {
  return album.startsWith('vdo-')
}

type ListedRow = { name: string; updated: string }

function filterRows(
  rows: ListedRow[],
  videoMode: boolean,
  wantedSection: string,
): ListedRow[] {
  return rows.filter((row) => {
    if (!rowMatchesKind(row.name, videoMode)) return false
    if (wantedSection && !objectInSection(row.name, wantedSection)) return false
    return true
  })
}

export async function handleList(req: Request, res: Response, publicBase: string): Promise<void> {
  const album = String(req.query.album ?? '')
  const section = String(req.query.section ?? '').trim()
  const pinCover = String(req.query.pinCover ?? '').trim()
  const pageSize = Math.min(40, Math.max(1, Number(req.query.pageSize) || 10))
  const page = Math.max(1, Number(req.query.page) || 1)

  if (!isListAlbum(album)) {
    res.status(400).json({ error: 'invalid_album' })
    return
  }
  if (album === PREWEDDING && section && section !== UNSORTED_ID && !isSectionId(section)) {
    res.status(400).json({ error: 'invalid_section' })
    return
  }
  if (album === WEDDING_DAY && section && !isWeddingDaySectionId(section)) {
    res.status(400).json({ error: 'invalid_section' })
    return
  }

  const bucket = getMediaBucket()
  if (!bucket) {
    res.status(503).json({ error: 'storage_not_configured' })
    return
  }

  const videoMode = wantsVideo(album)
  const prefix = albumPrefix(album)
  let rows = getListedFiles(prefix)
  if (!rows) {
    const [files] = await bucket.getFiles({ prefix })
    putListedFiles(prefix, files)
    rows = getListedFiles(prefix) ?? []
  }

  const sectionAware = album === PREWEDDING || album === WEDDING_DAY
  const wantedSection = sectionAware && section ? section : ''
  const matched = filterRows(rows, videoMode, wantedSection)

  if (videoMode) {
    matched.sort((a, b) => {
      const ta = Date.parse(a.updated) || 0
      const tb = Date.parse(b.updated) || 0
      return tb - ta
    })
  } else {
    matched.sort((a, b) => {
      const na = a.name.split('/').pop() || a.name
      const nb = b.name.split('/').pop() || b.name
      return na.localeCompare(nb, undefined, { numeric: true, sensitivity: 'base' })
    })
  }

  if (pinCover) {
    const pinAt = matched.findIndex((row) => row.name === pinCover)
    if (pinAt > 0) {
      const [pinned] = matched.splice(pinAt, 1)
      matched.unshift(pinned)
    }
  }

  const start = (page - 1) * pageSize
  const slice = matched.slice(start, start + pageSize)
  const hideFullMovie = album === SHORT_MOVIE_ALBUM && isShortMoviePreviewOnly()
  const items = slice.map((row) => {
    const mime = fileMimeFromRow(row.name, videoMode)
    const viewUrl = hideFullMovie ? '' : proxyFileUrl(publicBase, row.name)
    const downloadUrl = hideFullMovie
      ? ''
      : proxyFileUrl(publicBase, row.name, { disposition: 'attachment' })
    const thumbUrl =
      mime.startsWith('image/') && !videoMode
        ? proxyFileUrl(publicBase, row.name, { variant: 'thumb' })
        : viewUrl
    return {
      id: row.name,
      name: row.name.split('/').pop() || 'file',
      mime,
      viewUrl,
      downloadUrl,
      thumbUrl,
    }
  })

  res.setHeader('Cache-Control', 'private, max-age=15')
  res.json({
    album,
    page,
    pageSize,
    total: matched.length,
    hasMore: start + pageSize < matched.length,
    items,
  })
}