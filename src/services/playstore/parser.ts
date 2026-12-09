import type { AggregatedApp } from '@/services/types'
import { formatCompactNumber } from '@/shared/xml'
import { isValidPlayPackageId, PlaySoftwareJsonLdSchema, type PlaySoftwareJsonLd } from './schema'

const CATEGORY_DISPLAY_MAP: Record<string, string> = {
  ART_AND_DESIGN: 'Art & Design',
  AUTO_AND_VEHICLES: 'Auto & Vehicles',
  BEAUTY: 'Beauty',
  BOOKS_AND_REFERENCE: 'Books & Reference',
  BUSINESS: 'Business',
  COMICS: 'Comics',
  COMMUNICATION: 'Communication',
  DATING: 'Dating',
  EDUCATION: 'Education',
  ENTERTAINMENT: 'Entertainment',
  EVENTS: 'Events',
  FINANCE: 'Finance',
  FOOD_AND_DRINK: 'Food & Drink',
  HEALTH_AND_FITNESS: 'Health & Fitness',
  HOUSE_AND_HOME: 'House & Home',
  LIBRARIES_AND_DEMO: 'Libraries & Demo',
  LIFESTYLE: 'Lifestyle',
  MAPS_AND_NAVIGATION: 'Navigation',
  MEDICAL: 'Medical',
  MUSIC_AND_AUDIO: 'Music & Audio',
  NEWS_AND_MAGAZINES: 'News & Magazines',
  PARENTING: 'Parenting',
  PERSONALIZATION: 'Personalization',
  PHOTOGRAPHY: 'Photography',
  PRODUCTIVITY: 'Productivity',
  SHOPPING: 'Shopping',
  SOCIAL: 'Social',
  SPORTS: 'Sports',
  TOOLS: 'Tools',
  TRAVEL_AND_LOCAL: 'Travel & Local',
  VIDEO_PLAYERS: 'Video Players',
  WEATHER: 'Weather',
  GAME: 'Games',
  GAME_ACTION: 'Action',
  GAME_ADVENTURE: 'Adventure',
  GAME_ARCADE: 'Arcade',
  GAME_BOARD: 'Board',
  GAME_CARD: 'Card',
  GAME_CASINO: 'Casino',
  GAME_CASUAL: 'Casual',
  GAME_EDUCATIONAL: 'Educational',
  GAME_MUSIC: 'Music',
  GAME_PUZZLE: 'Puzzle',
  GAME_RACING: 'Racing',
  GAME_ROLE_PLAYING: 'Role Playing',
  GAME_SIMULATION: 'Simulation',
  GAME_SPORTS: 'Sports',
  GAME_STRATEGY: 'Strategy',
  GAME_TRIVIA: 'Trivia',
  GAME_WORD: 'Word',
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16)
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : ''
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10)
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : ''
    })
}

export function formatPlayCategory(rawCategory?: string): string {
  if (!rawCategory) return 'Apps'
  const trimmed = rawCategory.trim()
  if (!trimmed) return 'Apps'
  const upper = trimmed.toUpperCase()
  if (CATEGORY_DISPLAY_MAP[upper]) {
    return CATEGORY_DISPLAY_MAP[upper]
  }
  if (/^[A-Z0-9_]+$/.test(trimmed)) {
    const cleaned = trimmed.replace(/^GAME_/, '')
    return cleaned
      .split('_')
      .filter(Boolean)
      .map(part =>
        part === 'AND' ? '&' : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
      )
      .join(' ')
  }
  return trimmed
}

/**
 * Normalizes Play Store version strings; filters out "Varies with device" (including localized variants)
 * so cards gracefully fall back instead of printing "vVaries with device".
 */
export function normalizePlayVersion(raw?: unknown): string {
  if (typeof raw !== 'string') return ''
  const cleaned = raw.trim()
  if (!cleaned || cleaned.length > 32) return ''
  if (
    /varies\s+with\s+device|기기에\s*따라|端末により|デバイスの種類|varía\s+según/i.test(cleaned)
  ) {
    return ''
  }
  // Must contain at least one digit (e.g. "1.2.3", "2026.01", "v2.0")
  if (!/\d/.test(cleaned)) {
    return ''
  }
  return cleaned.replace(/^v(?=\d)/i, '')
}

function isValidReleaseYear(year: number): boolean {
  const maxYear = new Date().getUTCFullYear() + 1
  return Number.isFinite(year) && year >= 2008 && year <= maxYear
}

function parseYearFromEpochOrText(node: unknown): { year?: number; isoDate?: string } {
  if (!Array.isArray(node)) return {}

  // Preferred: language-independent Unix epoch seconds (e.g. ["Jul 11, 2024", [1720736827, 569000000]])
  const epochTuple = node[1]
  if (
    Array.isArray(epochTuple) &&
    typeof epochTuple[0] === 'number' &&
    epochTuple[0] > 1_200_000_000
  ) {
    const date = new Date(epochTuple[0] * 1000)
    const year = date.getUTCFullYear()
    if (isValidReleaseYear(year)) {
      return { year, isoDate: date.toISOString() }
    }
  }

  // Fallback: extract 4-digit year from localized date text
  if (typeof node[0] === 'string') {
    const match = /\b(20\d{2})\b/.exec(node[0])
    if (match?.[1]) {
      const year = Number(match[1])
      if (isValidReleaseYear(year)) {
        return { year }
      }
    }
  }

  return {}
}

/**
 * Extracts a balanced JSON value (array or object) starting at `startIndex` while respecting string escapes.
 */
function sliceBalancedJson(source: string, startIndex: number): string | null {
  const open = source[startIndex]
  if (open !== '[' && open !== '{') return null

  let depth = 0
  let inString = false
  let escaped = false

  for (let i = startIndex; i < source.length; i++) {
    const ch = source[i]
    if (inString) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }

    if (ch === '"') {
      inString = true
      continue
    }
    if (ch === '[' || ch === '{') {
      depth++
    } else if (ch === ']' || ch === '}') {
      depth--
      if (depth === 0) {
        return source.slice(startIndex, i + 1)
      }
    }
  }

  return null
}

/**
 * Extracts Google Play `AF_initDataCallback({key: 'ds:N', ..., data: ...})` JSON blocks safely.
 */
export function extractAfInitDataCallbacks(html: string): Map<string, unknown> {
  const blocks = new Map<string, unknown>()
  const headerRegex = /AF_initDataCallback\(\{key:\s*'(ds:\d+)'[^}]*?data:/g

  let match: RegExpExecArray | null
  while ((match = headerRegex.exec(html)) !== null) {
    const key = match[1]
    if (!key) continue

    let cursor = headerRegex.lastIndex
    while (cursor < html.length && /\s/.test(html[cursor] ?? '')) {
      cursor++
    }

    const rawJson = sliceBalancedJson(html, cursor)
    if (!rawJson) continue

    try {
      blocks.set(key, JSON.parse(rawJson))
    } catch {
      // Ignore malformed/unsupported blocks gracefully
    }
  }

  return blocks
}

function isSoftwareApplicationType(typeField: unknown): boolean {
  if (typeField === 'SoftwareApplication') return true
  if (Array.isArray(typeField)) {
    return typeField.includes('SoftwareApplication')
  }
  return false
}

/**
 * Extracts the primary `SoftwareApplication` JSON-LD payload from a Google Play app details page.
 */
export function extractJsonLdSoftwareApp(html: string): PlaySoftwareJsonLd | null {
  const scriptRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let match: RegExpExecArray | null

  while ((match = scriptRegex.exec(html)) !== null) {
    const raw = match[1]?.trim()
    if (!raw) continue

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      continue
    }

    const candidates: unknown[] = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' &&
          parsed !== null &&
          '@graph' in parsed &&
          Array.isArray((parsed as { '@graph': unknown })['@graph'])
        ? (parsed as { '@graph': unknown[] })['@graph']
        : [parsed]

    for (const candidate of candidates) {
      if (
        typeof candidate === 'object' &&
        candidate !== null &&
        '@type' in candidate &&
        isSoftwareApplicationType((candidate as { '@type': unknown })['@type'])
      ) {
        const validated = PlaySoftwareJsonLdSchema.safeParse(candidate)
        if (validated.success) {
          return validated.data
        }
      }
    }
  }

  return null
}

function extractAuthorName(author: PlaySoftwareJsonLd['author']): string | undefined {
  if (!author) return undefined
  if (typeof author === 'string') return author.trim() || undefined
  if (Array.isArray(author)) return author[0]?.name.trim() || undefined
  return author.name.trim() || undefined
}

/**
 * Recursively finds a Google Play Android minimum OS tuple `[apiLevel, "8.0"]` inside `root[140][1]`.
 */
function findMinAndroidVersion(node: unknown, depth = 0): string | undefined {
  if (depth > 8 || !Array.isArray(node)) return undefined

  if (
    node.length === 2 &&
    typeof node[0] === 'number' &&
    Number.isInteger(node[0]) &&
    node[0] >= 1 &&
    node[0] <= 60 &&
    typeof node[1] === 'string' &&
    /^\d{1,2}(?:\.\d{1,2})?$/.test(node[1].trim())
  ) {
    return node[1].trim()
  }

  for (const child of node) {
    const found = findMinAndroidVersion(child, depth + 1)
    if (found) return found
  }

  return undefined
}

interface Ds5Enrichment {
  title?: string
  developerName?: string
  category?: string
  version?: string
  minimumOsVersion?: string
  releaseYear?: number
  releaseDate?: string
  updatedAt?: string
  minInstalls?: number
  installsText?: string
  ratingValue?: number
  ratingCount?: number
}

function extractDs5Enrichment(blocks: Map<string, unknown>): Ds5Enrichment {
  const ds5 = blocks.get('ds:5')
  if (!Array.isArray(ds5)) return {}

  const level1 = ds5[1]
  if (!Array.isArray(level1)) return {}
  const root = level1[2]
  if (!Array.isArray(root)) return {}

  const title =
    Array.isArray(root[0]) && typeof root[0][0] === 'string' ? root[0][0].trim() : undefined

  const devFrom68 =
    Array.isArray(root[68]) && typeof root[68][0] === 'string' ? root[68][0].trim() : undefined
  const devFrom37 =
    Array.isArray(root[37]) && typeof root[37][0] === 'string' ? root[37][0].trim() : undefined
  const developerName = devFrom68 || devFrom37

  let category: string | undefined
  if (
    Array.isArray(root[79]) &&
    Array.isArray(root[79][0]) &&
    Array.isArray(root[79][0][0]) &&
    typeof root[79][0][0][0] === 'string'
  ) {
    category = root[79][0][0][0].trim() || undefined
  }

  let minInstalls: number | undefined
  let installsText: string | undefined
  if (Array.isArray(root[13]) && typeof root[13][1] === 'number' && root[13][1] > 0) {
    minInstalls = Math.floor(root[13][1])
    installsText = `${formatCompactNumber(minInstalls)}+`
  } else if (Array.isArray(root[13]) && typeof root[13][0] === 'string') {
    const digits = Number(root[13][0].replace(/[^0-9]/g, ''))
    if (Number.isFinite(digits) && digits > 0) {
      minInstalls = Math.floor(digits)
      installsText = `${formatCompactNumber(minInstalls)}+`
    }
  }

  let ratingValue: number | undefined
  let ratingCount: number | undefined
  if (Array.isArray(root[51])) {
    const scoreNode = root[51][0]
    if (
      Array.isArray(scoreNode) &&
      typeof scoreNode[1] === 'number' &&
      scoreNode[1] >= 0 &&
      scoreNode[1] <= 5
    ) {
      ratingValue = scoreNode[1]
    }
    const countNode = root[51][2]
    if (Array.isArray(countNode) && typeof countNode[1] === 'number' && countNode[1] >= 0) {
      ratingCount = Math.floor(countNode[1])
    }
  }

  const releaseInfo = parseYearFromEpochOrText(root[10])

  let updatedAt: string | undefined
  if (Array.isArray(root[145]) && Array.isArray(root[145][0])) {
    const updatedInfo = parseYearFromEpochOrText(root[145][0])
    updatedAt = updatedInfo.isoDate
  }

  let version: string | undefined
  let minimumOsVersion: string | undefined
  if (Array.isArray(root[140])) {
    const versionBranch = root[140][0]
    if (Array.isArray(versionBranch) && Array.isArray(versionBranch[0])) {
      const normalized = normalizePlayVersion(versionBranch[0][0])
      if (normalized) {
        version = normalized
      }
    }
    minimumOsVersion = findMinAndroidVersion(root[140][1])
  }

  return {
    title,
    developerName,
    category,
    version,
    minimumOsVersion,
    releaseYear: releaseInfo.year,
    releaseDate: releaseInfo.isoDate,
    updatedAt,
    minInstalls,
    installsText,
    ratingValue,
    ratingCount,
  }
}

/**
 * Parses a Google Play app details HTML page into a normalized `AggregatedApp`.
 * Uses stable `SoftwareApplication` JSON-LD as primary source and enriches with `AF_initDataCallback` `ds:5`
 * using graceful degradation so layout changes in Google's internal arrays never break core rendering.
 */
export function parsePlayAppDetailsHtml(
  packageId: string,
  html: string,
  options: { country: string }
): AggregatedApp | null {
  const jsonLd = extractJsonLdSoftwareApp(html)
  let ds5: Ds5Enrichment
  try {
    const blocks = extractAfInitDataCallbacks(html)
    ds5 = extractDs5Enrichment(blocks)
  } catch {
    ds5 = {}
  }

  const trackName = jsonLd?.name ?? ds5.title
  if (!trackName) {
    return null
  }

  const artistName =
    extractAuthorName(jsonLd?.author) ?? ds5.developerName ?? 'Google Play Developer'
  const primaryGenreName = ds5.category ?? formatPlayCategory(jsonLd?.applicationCategory)
  const artworkUrl100 = jsonLd?.image ?? ''

  const rawRating = jsonLd?.aggregateRating?.ratingValue ?? ds5.ratingValue ?? 0
  const rawCount = jsonLd?.aggregateRating?.ratingCount ?? ds5.ratingCount ?? 0
  const hasValidRating = rawCount > 0 && rawRating > 0

  return {
    store: 'playstore',
    trackId: packageId,
    trackName,
    artistName,
    primaryGenreName,
    artworkUrl100,
    version: ds5.version ?? '',
    minimumOsVersion: ds5.minimumOsVersion,
    releaseDate: ds5.releaseDate,
    releaseYear: ds5.releaseYear,
    currentVersionReleaseDate: ds5.updatedAt ?? ds5.releaseDate,
    weightedRating: hasValidRating ? roundToOneDecimal(rawRating) : 0,
    totalRatings: hasValidRating ? rawCount : 0,
    installsText: ds5.installsText,
    minInstalls: ds5.minInstalls,
    platforms: ['Android'],
    countriesFound: [options.country.toLowerCase()],
  }
}

function cleanDeveloperPageTitle(rawTitle?: string): string | undefined {
  if (!rawTitle) return undefined
  const decoded = decodeHtmlEntities(rawTitle).trim()
  if (!decoded) return undefined

  // English pattern: "Android Apps by Google LLC on Google Play"
  const enMatch = /^Android Apps by\s+(.+?)\s+on Google Play$/i.exec(decoded)
  if (enMatch?.[1]?.trim()) {
    return enMatch[1].trim()
  }

  // Korean pattern: "Google Play의 <Dev> Android 앱"
  const koMatch = /^Google Play의\s+(.+?)\s+Android\s*앱$/i.exec(decoded)
  if (koMatch?.[1]?.trim()) {
    return koMatch[1].trim()
  }

  // Generic fallback: strip trailing " - Google Play" / " on Google Play"
  const stripped = decoded
    .replace(/\s*(?:[-–—|]\s*Apps on Google Play|on Google Play|[-–—|]\s*Google Play)$/i, '')
    .trim()
  if (!stripped || /^Google Play$/i.test(stripped) || /^Not Found$/i.test(stripped)) {
    return undefined
  }
  return stripped
}

function collectDs3Packages(node: unknown, out: string[], seen: Set<string>, depth = 0): void {
  if (depth > 16 || !Array.isArray(node)) return
  if (
    node.length >= 2 &&
    typeof node[0] === 'string' &&
    node[1] === 7 &&
    isValidPlayPackageId(node[0]) &&
    !seen.has(node[0])
  ) {
    seen.add(node[0])
    out.push(node[0])
    return
  }
  for (const child of node) {
    collectDs3Packages(child, out, seen, depth + 1)
  }
}

export interface ParsedPlayDeveloperPage {
  developerName?: string
  packageIds: string[]
}

/**
 * Parses a Google Play developer page (`/store/apps/dev?id=...` or `/store/apps/developer?id=...`)
 * to extract the publisher display name and ordered unique package IDs.
 */
export function parsePlayDeveloperHtml(html: string): ParsedPlayDeveloperPage {
  const ogTitleMatch =
    /<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i.exec(html) ??
    /<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:title["']/i.exec(html)
  const titleMatch = /<title[^>]*>([^<]+)<\/title>/i.exec(html)
  const developerName = cleanDeveloperPageTitle(ogTitleMatch?.[1] ?? titleMatch?.[1])

  const packageIds: string[] = []
  const seen = new Set<string>()

  // 1. Primary: app detail links rendered on the developer page
  const linkRegex = /\/store\/apps\/details\?id=([a-zA-Z0-9_.]+)/g
  let match: RegExpExecArray | null
  while ((match = linkRegex.exec(html)) !== null) {
    const pkg = match[1]
    if (pkg && isValidPlayPackageId(pkg) && !seen.has(pkg)) {
      seen.add(pkg)
      packageIds.push(pkg)
    }
  }

  // 2. Supplement: package tuples inside AF_initDataCallback ds:3
  try {
    const blocks = extractAfInitDataCallbacks(html)
    const ds3 = blocks.get('ds:3')
    if (ds3) {
      collectDs3Packages(ds3, packageIds, seen)
    }
  } catch {
    // Ignore optional ds:3 parse failure
  }

  return {
    developerName,
    packageIds,
  }
}
