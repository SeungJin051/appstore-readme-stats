import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { detectSupportedImageMime } from '@/services/iconFetcher'
import { MAX_MEDIA_SLIDES, type MediaSlide, type MediaSlideInput } from './schema'

export const MAX_MEDIA_IMAGE_BYTES = 1024 * 1024 // 1 MiB per photo for fast Camo loading
const DEFAULT_MEDIA_TIMEOUT_MS = 8000

export interface LoadMediaOptions {
  fetchImpl?: typeof fetch
  cwd?: string
  timeoutMs?: number
}

interface LoadedImageAsset {
  dataUri: string
  width?: number
  height?: number
}

/**
 * Extracts natural pixel dimensions directly from raw PNG or JPEG bytes without external libraries.
 */
export function extractImageDimensions(
  bytes: Uint8Array
): { width: number; height: number } | undefined {
  // PNG: 8-byte signature followed by IHDR chunk (width at bytes 16..19, height at 20..23)
  if (
    bytes.length >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const width = view.getUint32(16, false)
    const height = view.getUint32(20, false)
    return width > 0 && height > 0 ? { width, height } : undefined
  }

  // JPEG: SOI (0xFF 0xD8) followed by marker segments until SOF
  if (bytes.length >= 11 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    let offset = 2
    while (offset + 4 <= bytes.length) {
      if (bytes[offset] !== 0xff) break
      while (offset < bytes.length && bytes[offset] === 0xff) {
        offset += 1
      }
      if (offset >= bytes.length) break
      const marker = bytes[offset]!
      offset += 1

      if (
        marker === 0xd8 ||
        marker === 0xd9 ||
        (marker >= 0xd0 && marker <= 0xd7) ||
        marker === 0x01
      ) {
        continue
      }
      if (marker === 0xda) break

      if (offset + 2 > bytes.length) break
      const segLen = view.getUint16(offset, false)
      if (segLen < 2 || offset + segLen > bytes.length) break

      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      if (isSof && segLen >= 7) {
        const height = view.getUint16(offset + 3, false)
        const width = view.getUint16(offset + 5, false)
        return width > 0 && height > 0 ? { width, height } : undefined
      }

      offset += segLen
    }
  }

  return undefined
}

function loadLocalImageAsset(relativePath: string, cwd: string): LoadedImageAsset | undefined {
  try {
    const resolved = path.resolve(cwd, relativePath)
    const rel = path.relative(cwd, resolved)
    if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
      return undefined
    }
    const stat = statSync(resolved)
    if (!stat.isFile() || stat.size === 0 || stat.size > MAX_MEDIA_IMAGE_BYTES) {
      return undefined
    }
    const bytes = new Uint8Array(readFileSync(resolved))
    const mime = detectSupportedImageMime(bytes)
    if (!mime) {
      return undefined
    }
    const dims = extractImageDimensions(bytes)
    return {
      dataUri: `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`,
      width: dims?.width,
      height: dims?.height,
    }
  } catch {
    return undefined
  }
}

async function fetchRemoteImageAsset(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<LoadedImageAsset | undefined> {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return undefined

    const response = await fetchImpl(url, {
      headers: {
        Accept: 'image/png,image/jpeg,*/*;q=0.1',
      },
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (!response.ok) return undefined
    const headerType = response.headers.get('content-type')
    if (headerType?.toLowerCase().includes('webp')) return undefined

    const contentLength = response.headers.get('content-length')
    if (contentLength) {
      const declared = Number(contentLength)
      if (Number.isFinite(declared) && declared > MAX_MEDIA_IMAGE_BYTES) {
        await response.body?.cancel().catch(() => undefined)
        return undefined
      }
    }

    const buffer = await response.arrayBuffer()
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_MEDIA_IMAGE_BYTES) {
      return undefined
    }

    const bytes = new Uint8Array(buffer)
    const mime = detectSupportedImageMime(bytes, headerType)
    if (!mime) return undefined

    const dims = extractImageDimensions(bytes)
    return {
      dataUri: `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`,
      width: dims?.width,
      height: dims?.height,
    }
  } catch {
    return undefined
  }
}

/**
 * Fetches or reads up to 4 media slide images and converts them to Safari-safe PNG/JPEG Base64 Data URIs.
 * Enforces Guardrails #1 (no external URLs in README SVGs) and #2 (blocks WebP).
 */
export async function inlineMediaSlideImages(
  slides: MediaSlideInput[],
  options: LoadMediaOptions = {}
): Promise<MediaSlide[]> {
  const fetchImpl = options.fetchImpl ?? fetch
  const cwd = options.cwd ?? process.cwd()
  const timeoutMs = options.timeoutMs ?? DEFAULT_MEDIA_TIMEOUT_MS
  const targets = slides.slice(0, MAX_MEDIA_SLIDES)

  const settled = await Promise.allSettled(
    targets.map(slide => {
      if (/^https:\/\//i.test(slide.src)) {
        return fetchRemoteImageAsset(slide.src, fetchImpl, timeoutMs)
      }
      return Promise.resolve(loadLocalImageAsset(slide.src, cwd))
    })
  )

  return targets.map((slide, index) => {
    const result = settled[index]
    const asset = result?.status === 'fulfilled' ? result.value : undefined
    return {
      ...slide,
      imageDataUri: asset?.dataUri,
      imageWidth: asset?.width,
      imageHeight: asset?.height,
    }
  })
}
