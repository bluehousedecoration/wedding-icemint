import type { Request, Response } from 'express'
import { isShortMoviePreviewOnly, SHORT_MOVIE_ALBUM } from '../config'
import { getMediaBucket, mimeOf, objectNameFromId } from '../gcsMedia'
import { isThumbAsset, thumbObjectName } from '../mediaUrls'

export async function handleFile(req: Request, res: Response): Promise<void> {
  const fileId = String(req.query.fileId ?? '')
  const disposition = req.query.disposition === 'attachment' ? 'attachment' : 'inline'
  const variant = req.query.variant === 'thumb' ? 'thumb' : 'full'
  let objectName = objectNameFromId(fileId)

  if (!objectName) {
    res.status(400).send('missing fileId')
    return
  }

  if (objectName.startsWith(`${SHORT_MOVIE_ALBUM}/`) && isShortMoviePreviewOnly()) {
    res.status(403).send('preview_only')
    return
  }

  const bucket = getMediaBucket()
  if (!bucket) {
    res.status(503).send('storage_not_configured')
    return
  }

  if (variant === 'thumb' && disposition === 'inline' && !isThumbAsset(objectName)) {
    const thumbName = thumbObjectName(objectName)
    const thumb = bucket.file(thumbName)
    const [thumbOk] = await thumb.exists()
    if (thumbOk) objectName = thumbName
  }

  const file = bucket.file(objectName)
  const [exists] = await file.exists()
  if (!exists) {
    res.status(404).send('not_found')
    return
  }

  const [meta] = await file.getMetadata()
  const fileName = objectName.split('/').pop() || 'download'
  const mime = meta.contentType || mimeOf(file)

  res.setHeader('Content-Type', mime)
  res.setHeader('Content-Disposition', `${disposition}; filename="${encodeURIComponent(fileName)}"`)
  const cache =
    disposition === 'inline'
      ? 'public, max-age=3600, stale-while-revalidate=86400'
      : 'private, max-age=300'
  res.setHeader('Cache-Control', cache)

  file
    .createReadStream()
    .on('error', () => {
      if (!res.headersSent) res.status(500).end()
    })
    .pipe(res)
}
