// Shop photos are shrunk on the phone before upload, so they fit in Firestore (Cloud Storage needs the paid
// plan) and load quickly on a weak signal: a ~1280 px photo under 300 KB, and a ~400 px cover under 40 KB.

export const PHOTO_MAX_CHARS = 300_000
export const THUMB_MAX_CHARS = 38_000

async function load(file: Blob) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    // Older Safari: fall back to an <img>, which also applies the photo's rotation.
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      return img
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

function encode(source: ImageBitmap | HTMLImageElement, maxSide: number, maxChars: number) {
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(source.width * scale)
  canvas.height = Math.round(source.height * scale)
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height)
  // WebP is about a third smaller; Safari can't write it and returns PNG, so use JPEG there.
  const type = canvas.toDataURL('image/webp', 0.5).startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg'
  for (let q = 0.8; q >= 0.3; q -= 0.1) {
    const url = canvas.toDataURL(type, q)
    if (url.length <= maxChars) return url
  }
  return null
}

export class PhotoError extends Error {}

/** Returns the full photo and the small cover, both as data URLs. */
export async function preparePhoto(file: File) {
  if (!file.type.startsWith('image/')) throw new PhotoError('not-image')
  const source = await load(file).catch(() => {
    throw new PhotoError('unreadable')
  })
  const photo = encode(source, 1280, PHOTO_MAX_CHARS) ?? encode(source, 960, PHOTO_MAX_CHARS)
  const thumb = encode(source, 400, THUMB_MAX_CHARS) ?? encode(source, 300, THUMB_MAX_CHARS)
  if ('close' in source) source.close()
  if (!photo || !thumb) throw new PhotoError('too-big')
  return { photo, thumb }
}
