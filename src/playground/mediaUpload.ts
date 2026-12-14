export interface ProcessedLocalMedia {
  /** Safe relative repo path used in media_items (e.g. "assets/desk-setup.jpg") */
  repoPath: string
  /** Friendly default slide title derived from the original filename */
  title: string
  /** Safari-safe Base64 JPEG Data URI (Guardrail #2: never WebP) */
  dataUri: string
  /** Encoded byte length for lightweight SVG feedback */
  byteSize: number
}

const MAX_WIDE_DIM = { width: 860, height: 480 }
const MAX_CARD_DIM = { width: 560, height: 380 }

export function buildLocalRepoPath(
  filename: string,
  index: number
): {
  repoPath: string
  title: string
} {
  const baseName = filename.replace(/\.[^.]+$/, '').trim()
  const friendlyTitle = baseName.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 48)

  const asciiSlug = baseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)

  const fileStem = asciiSlug || `photo-${index + 1}`
  return {
    repoPath: `assets/${fileStem}.jpg`,
    title: friendlyTitle || `Photo ${index + 1}`,
  }
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode image file'))
    img.src = objectUrl
  })
}

/**
 * Processes a user-dropped image 100% locally inside the browser (zero server upload):
 * resizes to fit the Apple Media card frame and encodes as Safari-safe Base64 JPEG.
 */
export async function processLocalImageFile(
  file: File,
  index: number,
  layout: 'card' | 'wide'
): Promise<ProcessedLocalMedia> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`Unsupported file "${file.name}" — please drop PNG, JPG, or WebP images.`)
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImageElement(objectUrl)
    const bounds = layout === 'wide' ? MAX_WIDE_DIM : MAX_CARD_DIM
    const scale = Math.min(1, bounds.width / img.naturalWidth, bounds.height / img.naturalHeight)
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale))
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable')
    }
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, targetW, targetH)
    ctx.drawImage(img, 0, 0, targetW, targetH)

    // Always encode as JPEG (Safari-safe inside standalone SVG, never WebP)
    const dataUri = canvas.toDataURL('image/jpeg', 0.78)
    const base64Part = dataUri.split(',')[1] ?? ''
    const byteSize = Math.floor((base64Part.length * 3) / 4)
    const { repoPath, title } = buildLocalRepoPath(file.name, index)

    return { repoPath, title, dataUri, byteSize }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export function downloadSvgFile(svgMarkup: string, filename: string): void {
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
