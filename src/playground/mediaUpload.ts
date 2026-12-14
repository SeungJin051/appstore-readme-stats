import { useEffect, useMemo, useState } from 'react'

export interface ProcessedLocalMedia {
  /** Safe relative repo path used in media_items (e.g. "assets/desk-setup.jpg") */
  repoPath: string
  /** Friendly default slide title derived from the original filename */
  title: string
  /** Safari-safe Base64 JPEG Data URI (Guardrail #2: never WebP) */
  dataUri: string
  /** Encoded byte length for lightweight SVG feedback */
  byteSize: number
  /** Resized pixel width preserving original aspect ratio */
  width: number
  /** Resized pixel height preserving original aspect ratio */
  height: number
}

const MAX_WIDE_DIM = { width: 860, height: 1120 }
const MAX_CARD_DIM = { width: 560, height: 560 }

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
 * resizes while preserving original aspect ratio and encodes as Safari-safe Base64 JPEG.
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

    return { repoPath, title, dataUri, byteSize, width: targetW, height: targetH }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Probes natural pixel dimensions of remote https:// photo URLs in the browser (no CORS required)
 * so Full Width (100%) media cards match the photo's original aspect ratio live in preview.
 */
export function useMediaImageDimensions(
  urls: string[]
): Record<string, { width: number; height: number }> {
  const [dimsMap, setDimsMap] = useState<Record<string, { width: number; height: number }>>({})

  const remoteUrls = useMemo(() => {
    const unique: string[] = []
    const seen = new Set<string>()
    for (const url of urls) {
      if (!/^https:\/\//i.test(url)) continue
      if (!seen.has(url)) {
        seen.add(url)
        unique.push(url)
      }
    }
    return unique
  }, [urls])

  const urlsKey = remoteUrls.join('\n')

  useEffect(() => {
    if (!urlsKey) return
    let cancelled = false
    const cleanups: Array<() => void> = []

    for (const url of urlsKey.split('\n')) {
      const img = new Image()
      img.referrerPolicy = 'no-referrer'
      img.onload = () => {
        if (cancelled) return
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          setDimsMap(prev => {
            const existing = prev[url]
            if (
              existing &&
              existing.width === img.naturalWidth &&
              existing.height === img.naturalHeight
            ) {
              return prev
            }
            return { ...prev, [url]: { width: img.naturalWidth, height: img.naturalHeight } }
          })
        }
      }
      img.src = url
      cleanups.push(() => {
        img.onload = null
        img.onerror = null
      })
    }

    return () => {
      cancelled = true
      for (const cleanup of cleanups) cleanup()
    }
  }, [urlsKey])

  return dimsMap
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
