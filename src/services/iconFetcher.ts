import { MAX_DOCK_ICONS } from '@/shared/constants'
import type { AggregatedApp } from './types'

export interface IconFetchOptions {
  fetchImpl?: typeof fetch
  timeoutMs?: number
  maxIcons?: number
}

export const MAX_ICON_BYTES = 256 * 1024

type SupportedImageMime = 'image/png' | 'image/jpeg'

/**
 * Inspects binary magic bytes strictly to enforce Safari SVG compatibility (PNG/JPEG only; blocks WebP & spoofed headers).
 */
export function detectSupportedImageMime(
  bytes: Uint8Array,
  headerContentType?: string | null
): SupportedImageMime | null {
  if (headerContentType?.toLowerCase().includes('webp')) {
    return null
  }

  // Reject WebP explicitly (RIFF....WEBP)
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return null
  }

  // Full 8-byte PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png'
  }

  // JPEG magic header: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }

  return null
}

/**
 * Normalizes Apple CDN artwork URLs to avoid .webp variants before requesting.
 */
export function normalizeArtworkUrlForSafari(url: string): string {
  return url.replace(/\.webp(\?.*)?$/i, '.png$1')
}

/**
 * Upgrades Apple CDN 60x60/100x100 thumb artwork URLs to 200x200 for crisp 3x Retina rendering.
 */
export function upgradeAppleArtworkUrl(url: string): string {
  try {
    const parsed = new URL(url)
    if (
      parsed.protocol !== 'https:' ||
      !/(^|\.)mzstatic\.com$/i.test(parsed.hostname) ||
      !parsed.pathname.startsWith('/image/thumb/')
    ) {
      return url
    }
    const upgradedPath = parsed.pathname.replace(
      /\/(60x60|100x100)bb\.(jpg|jpeg|png)$/i,
      '/200x200bb.$2'
    )
    if (upgradedPath === parsed.pathname) {
      return url
    }
    parsed.pathname = upgradedPath
    return parsed.toString()
  } catch {
    return url
  }
}

function isGoogleArtworkHost(hostname: string): boolean {
  return /^(?:play-lh|lh[0-9]*)\.googleusercontent\.com$/i.test(hostname)
}

/**
 * Rewrites Google Play CDN artwork URLs (`play-lh.googleusercontent.com` / `lh*.googleusercontent.com`)
 * to a compact 200x200 Retina image forced to PNG (`=s200-rp`) or JPEG (`=s200-rj`), preventing WebP responses.
 */
export function upgradeGoogleArtworkUrl(url: string, format: 'png' | 'jpeg' = 'png'): string {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' || !isGoogleArtworkHost(parsed.hostname)) {
      return url
    }
    const basePath = parsed.pathname.replace(/=[^/]+$/, '')
    const flag = format === 'jpeg' ? 's200-rj' : 's200-rp'
    parsed.pathname = `${basePath}=${flag}`
    parsed.search = ''
    parsed.hash = ''
    return parsed.toString()
  } catch {
    return url
  }
}

export function buildArtworkCandidateUrls(url: string): string[] {
  const safeUrl = normalizeArtworkUrlForSafari(url)
  const candidates: string[] = []
  const pushUnique = (candidate: string) => {
    if (candidate && !candidates.includes(candidate)) {
      candidates.push(candidate)
    }
  }

  const googlePng = upgradeGoogleArtworkUrl(safeUrl, 'png')
  if (googlePng !== safeUrl) {
    pushUnique(googlePng)
    pushUnique(upgradeGoogleArtworkUrl(safeUrl, 'jpeg'))
    pushUnique(safeUrl)
    return candidates
  }

  const appleRetina = upgradeAppleArtworkUrl(safeUrl)
  if (appleRetina !== safeUrl) {
    pushUnique(appleRetina)
  }
  pushUnique(safeUrl)
  return candidates
}

function isAllowedHttpsUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

async function tryFetchDataUri(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string | undefined> {
  if (!isAllowedHttpsUrl(url)) {
    return undefined
  }

  try {
    const response = await fetchImpl(url, {
      headers: {
        Accept: 'image/png,image/jpeg,*/*;q=0.1',
      },
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (!response.ok) {
      return undefined
    }

    const headerType = response.headers.get('content-type')
    if (headerType?.toLowerCase().includes('webp')) {
      return undefined
    }

    const contentLengthHeader = response.headers.get('content-length')
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader)
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_ICON_BYTES) {
        await response.body?.cancel().catch(() => undefined)
        return undefined
      }
    }

    const buffer = await response.arrayBuffer()
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_ICON_BYTES) {
      return undefined
    }

    const bytes = new Uint8Array(buffer)
    const mime = detectSupportedImageMime(bytes, headerType)
    if (!mime) {
      return undefined
    }

    const base64 = Buffer.from(bytes).toString('base64')
    return `data:${mime};base64,${base64}`
  } catch {
    return undefined
  }
}

export async function fetchIconAsDataUri(
  url: string,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}
): Promise<string | undefined> {
  if (!url) return undefined
  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? 3000

  const candidates = buildArtworkCandidateUrls(url)
  for (const candidate of candidates) {
    const result = await tryFetchDataUri(candidate, fetchImpl, timeoutMs)
    if (result) {
      return result
    }
  }

  return undefined
}

/**
 * Fetches and inlines Base64 PNG/JPEG icons for at most the top 6 rendered apps using Promise.allSettled.
 * Individual fetch failures gracefully leave `iconDataUri` undefined so the renderer uses an initial fallback.
 */
export async function inlineTopAppIcons(
  apps: AggregatedApp[],
  options: IconFetchOptions = {}
): Promise<AggregatedApp[]> {
  const maxIcons = Math.max(0, Math.min(options.maxIcons ?? MAX_DOCK_ICONS, MAX_DOCK_ICONS))
  const targets = apps.slice(0, maxIcons)

  const settled = await Promise.allSettled(
    targets.map(app =>
      app.iconDataUri && /^data:image\/(png|jpeg);base64,/i.test(app.iconDataUri)
        ? Promise.resolve(app.iconDataUri)
        : fetchIconAsDataUri(app.artworkUrl100, {
            fetchImpl: options.fetchImpl,
            timeoutMs: options.timeoutMs,
          })
    )
  )

  return apps.map((app, index) => {
    if (index >= targets.length) {
      return app
    }
    const result = settled[index]
    const iconDataUri = result?.status === 'fulfilled' ? result.value : undefined
    return {
      ...app,
      iconDataUri,
    }
  })
}
