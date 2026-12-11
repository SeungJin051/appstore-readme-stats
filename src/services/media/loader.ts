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

function loadLocalImageDataUri(relativePath: string, cwd: string): string | undefined {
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
    return `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`
  } catch {
    return undefined
  }
}

async function fetchRemoteImageDataUri(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string | undefined> {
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

    return `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`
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
        return fetchRemoteImageDataUri(slide.src, fetchImpl, timeoutMs)
      }
      return Promise.resolve(loadLocalImageDataUri(slide.src, cwd))
    })
  )

  return targets.map((slide, index) => {
    const result = settled[index]
    const imageDataUri = result?.status === 'fulfilled' ? result.value : undefined
    return {
      ...slide,
      imageDataUri,
    }
  })
}
