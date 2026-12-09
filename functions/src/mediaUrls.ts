export function isThumbAsset(objectName: string): boolean {
  return objectName.toLowerCase().endsWith('.thumb.webp')
}

/** path รูปย่อถัดจากต้นฉบับ เช่น a/b.jpg → a/b.thumb.webp */
export function thumbObjectName(objectName: string): string {
  const lastSlash = objectName.lastIndexOf('/')
  const dir = lastSlash >= 0 ? objectName.slice(0, lastSlash + 1) : ''
  const base = lastSlash >= 0 ? objectName.slice(lastSlash + 1) : objectName
  const dot = base.lastIndexOf('.')
  const stem = dot > 0 ? base.slice(0, dot) : base
  return `${dir}${stem}.thumb.webp`
}

/** URL สำหรับแสดงรูปย่อ — ไม่ซ้อน variant ถ้า object เป็น thumb อยู่แล้ว */
export function proxyThumbUrl(publicBase: string, objectName: string): string {
  if (isThumbAsset(objectName)) return proxyFileUrl(publicBase, objectName)
  return proxyFileUrl(publicBase, objectName, { variant: 'thumb' })
}

export function proxyFileUrl(
  publicBase: string,
  objectName: string,
  opts?: { disposition?: 'attachment'; variant?: 'thumb' },
): string {
  const base = publicBase.replace(/\/$/, '')
  const params = new URLSearchParams({ fileId: objectName })
  if (opts?.disposition === 'attachment') params.set('disposition', 'attachment')
  if (opts?.variant === 'thumb') params.set('variant', 'thumb')
  return `${base}/media/file?${params}`
}