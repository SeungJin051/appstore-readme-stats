import * as z from 'zod'

export const MAX_WEB_PROJECTS = 4

export const WEB_LAYOUTS = ['card', 'wide'] as const
export type WebProjectLayout = (typeof WEB_LAYOUTS)[number]

export interface WebProjectInputItem {
  url: string
  title?: string
  description?: string
  image?: string
}

export interface WebProjectCardData {
  url: string
  domain: string
  siteName?: string
  title: string
  description?: string
  ogImageUrl?: string
  ogImageDataUri?: string
  faviconUrl?: string
  faviconDataUri?: string
  layout: WebProjectLayout
}

export interface WebProjectsInput {
  webProjects: WebProjectInputItem[]
  webLayout: WebProjectLayout
}

function cleanText(value?: string): string | undefined {
  if (!value) return undefined
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u001F\u007F]+/g, ' ').trim()
  return cleaned || undefined
}

export function isPublicHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    if (!host || !host.includes('.')) return false
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^\[?(fe80|fc00|fd[0-9a-f]{2}|::1)/i.test(host)
    ) {
      return false
    }
    return true
  } catch {
    return false
  }
}

export function extractDisplayDomain(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    return parsed.hostname.replace(/^www\./i, '')
  } catch {
    return rawUrl
  }
}

export function extractDisplayUrlPath(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    const host = parsed.hostname.replace(/^www\./i, '')
    const path =
      parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.replace(/\/+$/, '') : ''
    return `${host}${path}`
  } catch {
    return rawUrl
  }
}

function validateOptionalImageRef(rawImage?: string): string | undefined {
  const cleaned = cleanText(rawImage)
  if (!cleaned) return undefined
  if (/^https:\/\//i.test(cleaned)) {
    return isPublicHttpsUrl(cleaned) ? cleaned : undefined
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(cleaned)) {
    return undefined
  }
  if (cleaned.startsWith('/') || cleaned.startsWith('\\') || cleaned.includes('..')) {
    return undefined
  }
  return cleaned
}

/**
 * Parses `web_projects` input (newline or ` | ` separated, up to 4 projects).
 * Supported per-entry formats:
 * - `https://linear.app` (auto-fetches OG title, description, image, and favicon)
 * - `https://linear.app :: Custom Title`
 * - `https://linear.app :: Custom Title :: Custom description`
 * - `https://linear.app :: Custom Title :: Custom description :: https://.../og.png` (or local `assets/og.png`)
 */
export function parseWebProjectItems(raw?: string): WebProjectInputItem[] {
  if (!raw?.trim()) return []

  const hasNewlines = /[\r\n]/.test(raw)
  const rawLines = hasNewlines ? raw.split(/\r?\n/) : raw.split(/\s+\|\s+/)

  const items: WebProjectInputItem[] = []
  const seenUrls = new Set<string>()

  for (const rawLine of rawLines) {
    const line = rawLine.trim()
    if (!line) continue
    if (items.length >= MAX_WEB_PROJECTS) break

    const parts = line.split(/\s*::\s*/)
    const rawUrl = cleanText(parts[0])
    if (!rawUrl) continue

    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
    if (!isPublicHttpsUrl(normalizedUrl)) {
      throw new z.ZodError([
        {
          code: 'custom',
          path: ['web_projects'],
          message: `Invalid web project URL "${rawUrl}" (must be a public https:// URL)`,
        },
      ])
    }

    const dedupeKey = normalizedUrl.replace(/\/+$/, '').toLowerCase()
    if (seenUrls.has(dedupeKey)) continue
    seenUrls.add(dedupeKey)

    const title = cleanText(parts[1])?.slice(0, 90)
    const description = cleanText(parts[2])?.slice(0, 220)
    const image = validateOptionalImageRef(parts[3])

    items.push({
      url: normalizedUrl,
      title,
      description,
      image,
    })
  }

  return items
}

export function parseWebProjectsInput(raw: {
  webProjects?: string
  webLayout?: string
}): WebProjectsInput {
  const webProjects = parseWebProjectItems(raw.webProjects)
  const rawLayout = (raw.webLayout ?? 'card').trim().toLowerCase()
  let webLayout: WebProjectLayout = 'card'
  if (rawLayout === 'wide' || rawLayout === 'full') {
    webLayout = 'wide'
  } else if (rawLayout && rawLayout !== 'card') {
    throw new z.ZodError([
      {
        code: 'custom',
        path: ['web_layout'],
        message: `Invalid web_layout "${raw.webLayout}" (expected "card" or "wide")`,
      },
    ])
  }

  return { webProjects, webLayout }
}
