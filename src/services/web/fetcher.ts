import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { detectSupportedImageMime } from '@/services/iconFetcher'
import {
  extractDisplayDomain,
  isPublicHttpsUrl,
  MAX_WEB_PROJECTS,
  type WebProjectCardData,
  type WebProjectInputItem,
  type WebProjectLayout,
} from './schema'

export const MAX_WEB_HTML_BYTES = 256 * 1024 // 256 KiB head/meta read cap
export const MAX_WEB_OG_IMAGE_BYTES = 1024 * 1024 // 1 MiB for OG preview image
export const MAX_WEB_FAVICON_BYTES = 256 * 1024 // 256 KiB for squircle favicon
const DEFAULT_WEB_TIMEOUT_MS = 8000

export interface FetchWebProjectsOptions {
  fetchImpl?: typeof fetch
  cwd?: string
  timeoutMs?: number
  layout?: WebProjectLayout
}

export interface ParsedOpenGraphMetadata {
  title?: string
  description?: string
  siteName?: string
  ogImageUrl?: string
  faviconUrls: string[]
}

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  middot: '·',
  bull: '•',
  copy: '©',
  reg: '®',
  trade: '™',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
    })
    .replace(
      /&([a-zA-Z]+);/g,
      (full, name: string) => NAMED_HTML_ENTITIES[name.toLowerCase()] ?? full
    )
}

function cleanMetaText(raw?: string): string | undefined {
  if (!raw) return undefined
  const decoded = decodeHtmlEntities(raw)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return decoded || undefined
}

function parseTagAttributes(tagContent: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const attrRegex =
    /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
  let match: RegExpExecArray | null
  while ((match = attrRegex.exec(tagContent)) !== null) {
    const key = match[1]?.toLowerCase()
    if (!key) continue
    const val = match[2] ?? match[3] ?? match[4] ?? ''
    attrs[key] = val
  }
  return attrs
}

function resolveHttpsAssetUrl(rawHref: string | undefined, pageUrl: string): string | undefined {
  const cleaned = cleanMetaText(rawHref)
  if (!cleaned) return undefined
  try {
    const resolved = new URL(cleaned, pageUrl)
    if (resolved.protocol !== 'https:') return undefined
    const href = resolved.toString()
    return isPublicHttpsUrl(href) ? href : undefined
  } catch {
    return undefined
  }
}

/**
 * Pure, zero-dependency HTML `<head>` Open Graph / Twitter Card / Apple Touch Icon parser.
 */
export function parseOpenGraphFromHtml(html: string, pageUrl: string): ParsedOpenGraphMetadata {
  const metaValues = new Map<string, string>()

  const metaRegex = /<meta\b([^>]*?)\/?>/gi
  let metaMatch: RegExpExecArray | null
  while ((metaMatch = metaRegex.exec(html)) !== null) {
    const attrs = parseTagAttributes(metaMatch[1] ?? '')
    const key = (attrs.property || attrs.name || attrs.itemprop || '').trim().toLowerCase()
    const content = cleanMetaText(attrs.content)
    if (key && content && !metaValues.has(key)) {
      metaValues.set(key, content)
    }
  }

  let docTitle: string | undefined
  const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)
  if (titleMatch?.[1]) {
    docTitle = cleanMetaText(titleMatch[1])
  }

  const appleIcons: string[] = []
  const pngIcons: string[] = []
  const otherIcons: string[] = []

  const linkRegex = /<link\b([^>]*?)\/?>/gi
  let linkMatch: RegExpExecArray | null
  while ((linkMatch = linkRegex.exec(html)) !== null) {
    const attrs = parseTagAttributes(linkMatch[1] ?? '')
    const rel = (attrs.rel || '').toLowerCase()
    const href = resolveHttpsAssetUrl(attrs.href, pageUrl)
    if (!href) continue
    const type = (attrs.type || '').toLowerCase()
    if (/\.svg(\?.*)?$/i.test(href) || type.includes('svg')) continue
    if (/\.webp(\?.*)?$/i.test(href) || type.includes('webp')) continue

    if (rel.includes('apple-touch-icon')) {
      appleIcons.push(href)
    } else if (rel.includes('icon')) {
      if (type.includes('png') || type.includes('jpeg') || /\.(png|jpe?g)(\?.*)?$/i.test(href)) {
        pngIcons.push(href)
      } else {
        otherIcons.push(href)
      }
    }
  }

  const originFallbacks: string[] = []
  try {
    const origin = new URL(pageUrl).origin
    originFallbacks.push(`${origin}/apple-touch-icon.png`)
  } catch {
    // ignore invalid origin
  }

  const faviconUrls = Array.from(
    new Set([...appleIcons, ...pngIcons, ...otherIcons, ...originFallbacks])
  )

  const rawOgImage =
    metaValues.get('og:image:secure_url') ||
    metaValues.get('og:image') ||
    metaValues.get('twitter:image:src') ||
    metaValues.get('twitter:image')

  return {
    title: metaValues.get('og:title') || metaValues.get('twitter:title') || docTitle,
    description:
      metaValues.get('og:description') ||
      metaValues.get('twitter:description') ||
      metaValues.get('description'),
    siteName: metaValues.get('og:site_name'),
    ogImageUrl: resolveHttpsAssetUrl(rawOgImage, pageUrl),
    faviconUrls,
  }
}

function loadLocalImageDataUri(
  relativePath: string,
  cwd: string,
  maxBytes: number
): string | undefined {
  try {
    const resolved = path.resolve(cwd, relativePath)
    const rel = path.relative(cwd, resolved)
    if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
      return undefined
    }
    const stat = statSync(resolved)
    if (!stat.isFile() || stat.size === 0 || stat.size > maxBytes) {
      return undefined
    }
    const bytes = new Uint8Array(readFileSync(resolved))
    const mime = detectSupportedImageMime(bytes)
    if (!mime) return undefined
    return `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`
  } catch {
    return undefined
  }
}

async function fetchSafeImageDataUri(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  maxBytes: number
): Promise<string | undefined> {
  if (!isPublicHttpsUrl(url)) return undefined
  try {
    const response = await fetchImpl(url, {
      headers: {
        Accept: 'image/png,image/jpeg,*/*;q=0.1',
        'User-Agent': 'Mozilla/5.0 (compatible; appstore-readme-stats/1.0)',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (!response.ok) return undefined
    const headerType = response.headers.get('content-type')
    if (headerType?.toLowerCase().includes('webp')) return undefined

    const contentLength = response.headers.get('content-length')
    if (contentLength) {
      const declared = Number(contentLength)
      if (Number.isFinite(declared) && declared > maxBytes) {
        await response.body?.cancel().catch(() => undefined)
        return undefined
      }
    }

    const buffer = await response.arrayBuffer()
    if (buffer.byteLength === 0 || buffer.byteLength > maxBytes) return undefined

    const bytes = new Uint8Array(buffer)
    const mime = detectSupportedImageMime(bytes, headerType)
    if (!mime) return undefined

    return `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`
  } catch {
    return undefined
  }
}

async function fetchHtmlHead(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string | undefined> {
  if (!isPublicHttpsUrl(url)) return undefined
  try {
    const response = await fetchImpl(url, {
      headers: {
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        'Accept-Language': 'en-US,en;q=0.9,ko;q=0.8',
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) return undefined

    const contentType = response.headers.get('content-type') || ''
    if (contentType && !/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      return undefined
    }

    if (response.body) {
      const reader = response.body.getReader()
      const chunks: Uint8Array[] = []
      let total = 0
      try {
        while (total < MAX_WEB_HTML_BYTES) {
          const { done, value } = await reader.read()
          if (done || !value) break
          const remaining = MAX_WEB_HTML_BYTES - total
          const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value
          chunks.push(slice)
          total += slice.byteLength
        }
      } finally {
        await reader.cancel().catch(() => undefined)
      }
      return Buffer.concat(chunks).toString('utf8')
    }

    const text = await response.text()
    return text.slice(0, MAX_WEB_HTML_BYTES)
  } catch {
    return undefined
  }
}

async function resolveFirstValidFavicon(
  urls: string[],
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<{ url?: string; dataUri?: string }> {
  for (const candidate of urls.slice(0, 4)) {
    const dataUri = await fetchSafeImageDataUri(
      candidate,
      fetchImpl,
      Math.min(timeoutMs, 5000),
      MAX_WEB_FAVICON_BYTES
    )
    if (dataUri) {
      return { url: candidate, dataUri }
    }
  }
  return {}
}

/**
 * Fetches Open Graph / Twitter Card metadata and inlines Safari-safe PNG/JPEG preview & favicon
 * images as Base64 Data URIs (Guardrails #1 & #2). Never throws on a single unreachable site.
 */
export async function fetchWebProjectCardData(
  item: WebProjectInputItem,
  options: FetchWebProjectsOptions = {}
): Promise<WebProjectCardData> {
  const fetchImpl = options.fetchImpl ?? fetch
  const cwd = options.cwd ?? process.cwd()
  const timeoutMs = options.timeoutMs ?? DEFAULT_WEB_TIMEOUT_MS
  const layout = options.layout ?? 'card'
  const domain = extractDisplayDomain(item.url)

  const html = await fetchHtmlHead(item.url, fetchImpl, timeoutMs)
  const parsed = html ? parseOpenGraphFromHtml(html, item.url) : { faviconUrls: [] }

  const imageSource = item.image || parsed.ogImageUrl
  const [ogImageDataUri, faviconResult] = await Promise.all([
    imageSource
      ? /^https:\/\//i.test(imageSource)
        ? fetchSafeImageDataUri(imageSource, fetchImpl, timeoutMs, MAX_WEB_OG_IMAGE_BYTES)
        : Promise.resolve(loadLocalImageDataUri(imageSource, cwd, MAX_WEB_OG_IMAGE_BYTES))
      : Promise.resolve(undefined),
    resolveFirstValidFavicon(parsed.faviconUrls, fetchImpl, timeoutMs),
  ])

  return {
    url: item.url,
    domain,
    siteName: parsed.siteName,
    title: item.title || parsed.title || domain,
    description: item.description ?? parsed.description,
    ogImageUrl: imageSource && /^https:\/\//i.test(imageSource) ? imageSource : undefined,
    ogImageDataUri,
    faviconUrl: faviconResult.url ?? parsed.faviconUrls[0],
    faviconDataUri: faviconResult.dataUri,
    layout,
  }
}

export async function fetchWebProjects(
  items: WebProjectInputItem[],
  options: FetchWebProjectsOptions = {}
): Promise<WebProjectCardData[]> {
  const targets = items.slice(0, MAX_WEB_PROJECTS)
  return Promise.all(targets.map(item => fetchWebProjectCardData(item, options)))
}
