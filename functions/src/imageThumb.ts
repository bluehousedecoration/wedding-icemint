const MAX_EDGE = 640

export async function buildPhotoThumb(
  input: Buffer,
): Promise<Buffer | null> {
  try {
    const sharp = (await import('sharp')).default
    return await sharp(input, { failOn: 'none' })
      .rotate()
      .resize(MAX_EDGE, MAX_EDGE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer()
  } catch {
    return null
  }
}