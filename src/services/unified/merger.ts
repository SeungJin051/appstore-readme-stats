import * as z from 'zod'
import { isValidPlayPackageId } from '@/services/playstore/schema'
import {
  ALL_PLATFORM_ORDER,
  type AggregatedApp,
  type AppPlatform,
  type PortfolioSummary,
  type StoreAppMetric,
} from '@/services/types'

export const CARD_MODES = ['separate', 'unified', 'both'] as const
export type CardMode = (typeof CARD_MODES)[number]

export const MAX_PAIR_APPS_INPUT = 50
const APPLE_NUMERIC_ID_REGEX = /^[1-9]\d{0,14}$/

export interface AppPair {
  appStoreId: string
  playAppId: string
}

/**
 * Extracts a numeric App Store trackId from a full App Store URL (`https://apps.apple.com/.../id6473753684`),
 * `id6473753684` token, or bare numeric ID (`6473753684`). Rejects developer URLs (`/developer/...`).
 */
export function extractPairAppStoreId(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^<(.+)>$/, '$1')
    .trim()
  if (!cleaned) return null
  if (APPLE_NUMERIC_ID_REGEX.test(cleaned)) return cleaned

  const bareIdMatch = /^id([1-9]\d{0,14})$/i.exec(cleaned)
  if (bareIdMatch) return bareIdMatch[1]!

  if (/^https?:\/\//i.test(cleaned) || /(?:apps|itunes)\.apple\.com/i.test(cleaned)) {
    try {
      const normalized = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`
      const parsed = new URL(normalized)
      const host = parsed.hostname.toLowerCase()
      if (host !== 'apps.apple.com' && host !== 'itunes.apple.com') return null
      if (/\/developer\//i.test(parsed.pathname)) return null
      const idMatch = /\/id([1-9]\d{0,14})(?:\/|$)/i.exec(parsed.pathname)
      if (idMatch) return idMatch[1]!
    } catch {
      return null
    }
  }

  return null
}

/**
 * Extracts a valid Google Play package ID from a full Play Store URL
 * (`https://play.google.com/store/apps/details?id=com.anthropic.claude`) or bare package name.
 */
export function extractPairPlayPackageId(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^<(.+)>$/, '$1')
    .trim()
  if (!cleaned) return null
  if (isValidPlayPackageId(cleaned)) return cleaned

  if (/^https?:\/\//i.test(cleaned) || /play\.google\.com/i.test(cleaned)) {
    try {
      const normalized = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`
      const parsed = new URL(normalized)
      if (parsed.hostname.toLowerCase() !== 'play.google.com') return null
      if (!/\/store\/apps\/details/i.test(parsed.pathname)) return null
      const idParam = parsed.searchParams.get('id')?.trim()
      if (idParam && isValidPlayPackageId(idParam)) return idParam
    } catch {
      return null
    }
  }

  return null
}

function tryResolvePairSides(left: string, right: string): AppPair | null {
  const leftApple = extractPairAppStoreId(left)
  const rightPlay = extractPairPlayPackageId(right)
  if (leftApple && rightPlay) {
    return { appStoreId: leftApple, playAppId: rightPlay }
  }
  const leftPlay = extractPairPlayPackageId(left)
  const rightApple = extractPairAppStoreId(right)
  if (leftPlay && rightApple) {
    return { appStoreId: rightApple, playAppId: leftPlay }
  }
  return null
}

function tryParseSinglePairEntry(entry: string): AppPair | null {
  // 1. Try splitting on explicit `↔`, `->`, `::`, or `=` (handles Play URLs containing `?id=...`)
  const explicitSep = /\s*(?:↔|<->|->|::)\s*/.exec(entry)
  if (explicitSep && explicitSep.index > 0) {
    const left = entry.slice(0, explicitSep.index).trim()
    const right = entry.slice(explicitSep.index + explicitSep[0].length).trim()
    const resolved = tryResolvePairSides(left, right)
    if (resolved) return resolved
  }

  for (let i = 1; i < entry.length - 1; i++) {
    if (entry[i] !== '=') continue
    const left = entry.slice(0, i).trim()
    const right = entry.slice(i + 1).trim()
    const resolved = tryResolvePairSides(left, right)
    if (resolved) return resolved
  }

  // 2. Two whitespace-separated store URLs or IDs (e.g. `https://apps.apple.com/.../id123 https://play.google.com/...`)
  const wsParts = entry.split(/\s+/).filter(Boolean)
  if (wsParts.length === 2) {
    return tryResolvePairSides(wsParts[0]!, wsParts[1]!)
  }

  return null
}

function splitPairEntries(raw?: string | string[]): string[] {
  if (!raw) return []
  const chunks = Array.isArray(raw) ? raw : String(raw).split(/[\r\n,]+/)
  const entries: string[] = []
  for (const chunk of chunks) {
    const trimmed = String(chunk).trim()
    if (!trimmed) continue
    // If a single line/comma chunk holds multiple space-separated `a=b` tokens (e.g. `111=com.a 222=com.b`), expand them
    if (!tryParseSinglePairEntry(trimmed)) {
      const wsParts = trimmed.split(/\s+/).filter(Boolean)
      if (wsParts.length > 1 && wsParts.every(part => part.includes('='))) {
        entries.push(...wsParts)
        continue
      }
    }
    entries.push(trimmed)
  }
  return entries
}

/**
 * Parses comma/newline/whitespace-separated `pair_apps` entries.
 * Accepts bare IDs (`6473753684=com.anthropic.claude`) as well as full App Store & Google Play URLs
 * in either order (with `=`, `↔`, or space separator).
 */
export function parseAppPairs(raw?: string | string[]): AppPair[] {
  const entries = splitPairEntries(raw)
  if (entries.length > MAX_PAIR_APPS_INPUT) {
    throw new z.ZodError([
      {
        code: 'custom',
        path: ['pairApps'],
        message: `At most ${MAX_PAIR_APPS_INPUT} app pairs are supported`,
      },
    ])
  }

  const pairs: AppPair[] = []
  const usedApple = new Set<string>()
  const usedPlay = new Set<string>()

  for (const entry of entries) {
    const resolved = tryParseSinglePairEntry(entry)
    if (!resolved) {
      throw new z.ZodError([
        {
          code: 'custom',
          path: ['pairApps'],
          message: `Invalid pair_apps entry "${entry}" (pair one App Store URL/ID with one Google Play URL/package name)`,
        },
      ])
    }

    if (!usedApple.has(resolved.appStoreId) && !usedPlay.has(resolved.playAppId)) {
      usedApple.add(resolved.appStoreId)
      usedPlay.add(resolved.playAppId)
      pairs.push(resolved)
    }
  }

  return pairs
}

function stripNonAlnumUnicode(value: string): string {
  return value.replace(/[^\p{L}\p{N}]+/gu, '')
}

function stripCommonStoreQualifiers(title: string): string {
  return title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+\bby\s+[^:\-–—|]+$/iu, '')
    .replace(/\s+\bfor\s+(?:iphone|ipad|ios|android|mac|macos)\b.*$/iu, '')
    .trim()
}

/**
 * Full normalized title preserving multi-word distinctions (e.g. "YouTube" vs "YouTube Kids").
 */
export function normalizeFullAppTitle(title: string): string {
  return stripNonAlnumUnicode(stripCommonStoreQualifiers(title))
}

/**
 * Main title before store marketing subtitles (`:`, ` - `, ` – `, ` — `, ` | `, ` · `, ` (`).
 * Preserves brand sub-products like "YouTube Kids" or "Google Maps" (no separator) so they never false-merge.
 */
export function normalizeMainAppTitle(title: string): string {
  const cleaned = stripCommonStoreQualifiers(title)
  const mainPart = cleaned.split(/\s*(?:[:|·(]|\s[-–—]\s)\s*/u)[0] ?? cleaned
  const normalizedMain = stripNonAlnumUnicode(mainPart)
  return normalizedMain.length >= 2 ? normalizedMain : normalizeFullAppTitle(title)
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

function parseTimestamp(isoDate?: string): number {
  if (!isoDate) return 0
  const parsed = Date.parse(isoDate)
  return Number.isNaN(parsed) ? 0 : parsed
}

function toStoreMetric(app: AggregatedApp): StoreAppMetric {
  return {
    rating: app.weightedRating,
    ratings: app.totalRatings,
    version: app.version || undefined,
    minimumOsVersion: app.minimumOsVersion,
    installsText: app.installsText,
  }
}

function mergeTwoApps(iosApp: AggregatedApp, playApp: AggregatedApp): AggregatedApp {
  const iosHasRatings = iosApp.totalRatings > 0 && iosApp.weightedRating > 0
  const playHasRatings = playApp.totalRatings > 0 && playApp.weightedRating > 0
  const totalRatings =
    (iosHasRatings ? iosApp.totalRatings : 0) + (playHasRatings ? playApp.totalRatings : 0)
  const weightedSum =
    (iosHasRatings ? iosApp.weightedRating * iosApp.totalRatings : 0) +
    (playHasRatings ? playApp.weightedRating * playApp.totalRatings : 0)

  const platformSet = new Set<AppPlatform>([...iosApp.platforms, ...playApp.platforms])
  const countriesSet = new Set<string>([...iosApp.countriesFound, ...playApp.countriesFound])

  let releaseYear = iosApp.releaseYear
  let releaseDate = iosApp.releaseDate
  if (
    playApp.releaseYear !== undefined &&
    (releaseYear === undefined || playApp.releaseYear < releaseYear)
  ) {
    releaseYear = playApp.releaseYear
    releaseDate = playApp.releaseDate
  }

  const currentVersionReleaseDate =
    parseTimestamp(playApp.currentVersionReleaseDate) >
    parseTimestamp(iosApp.currentVersionReleaseDate)
      ? playApp.currentVersionReleaseDate
      : iosApp.currentVersionReleaseDate

  return {
    store: 'unified',
    trackId: `${iosApp.trackId}+${playApp.trackId}`,
    trackName: iosApp.trackName || playApp.trackName,
    artistName: iosApp.artistName || playApp.artistName,
    primaryGenreName: iosApp.primaryGenreName || playApp.primaryGenreName,
    artworkUrl100: iosApp.artworkUrl100 || playApp.artworkUrl100,
    iconDataUri: iosApp.iconDataUri ?? playApp.iconDataUri,
    version: iosApp.version || playApp.version,
    minimumOsVersion: iosApp.minimumOsVersion ?? playApp.minimumOsVersion,
    releaseDate,
    releaseYear,
    currentVersionReleaseDate,
    weightedRating: totalRatings > 0 ? roundToOneDecimal(weightedSum / totalRatings) : 0,
    totalRatings,
    installsText: playApp.installsText,
    minInstalls: playApp.minInstalls,
    storeMetrics: {
      appStore: toStoreMetric(iosApp),
      playStore: toStoreMetric(playApp),
    },
    platforms: ALL_PLATFORM_ORDER.filter(p => platformSet.has(p)),
    countriesFound: Array.from(countriesSet),
  }
}

function wrapUnmatchedApp(app: AggregatedApp, origin: 'appstore' | 'playstore'): AggregatedApp {
  return {
    ...app,
    store: 'unified',
    storeMetrics:
      origin === 'appstore' ? { appStore: toStoreMetric(app) } : { playStore: toStoreMetric(app) },
  }
}

export interface MergePortfoliosOptions {
  pairs?: AppPair[]
}

/**
 * Merges an Apple App Store summary and a Google Play Store summary into a single deduplicated
 * `unified` PortfolioSummary using:
 * 1. Explicit `pair_apps` mappings
 * 2. 1:1 single-app fast path (when each store has exactly 1 app)
 * 3. Automatic exact full-title and main-title (pre-subtitle) normalization matching
 */
export function mergePortfoliosToUnified(
  appStore: PortfolioSummary,
  playStore: PortfolioSummary,
  options: MergePortfoliosOptions = {}
): PortfolioSummary {
  const iosApps = appStore.apps
  const playApps = playStore.apps

  const matchedIos = new Set<number>()
  const matchedPlay = new Set<number>()
  const mergedEntries: Array<{
    app: AggregatedApp
    rawWeightedSum: number
    rawRatingCount: number
  }> = []

  const recordMergedPair = (iosIdx: number, playIdx: number) => {
    const iosApp = iosApps[iosIdx]
    const playApp = playApps[playIdx]
    if (!iosApp || !playApp) return
    matchedIos.add(iosIdx)
    matchedPlay.add(playIdx)
    const combined = mergeTwoApps(iosApp, playApp)
    const iosCount = iosApp.totalRatings > 0 && iosApp.weightedRating > 0 ? iosApp.totalRatings : 0
    const playCount =
      playApp.totalRatings > 0 && playApp.weightedRating > 0 ? playApp.totalRatings : 0
    mergedEntries.push({
      app: combined,
      rawWeightedSum: iosCount * iosApp.weightedRating + playCount * playApp.weightedRating,
      rawRatingCount: iosCount + playCount,
    })
  }

  let matchedCount = 0

  // Tier 0: Explicit pair_apps mappings
  for (const pair of options.pairs ?? []) {
    const iosIdx = iosApps.findIndex(
      (app, idx) => !matchedIos.has(idx) && String(app.trackId) === pair.appStoreId
    )
    const playIdx = playApps.findIndex(
      (app, idx) => !matchedPlay.has(idx) && String(app.trackId) === pair.playAppId
    )
    if (iosIdx !== -1 && playIdx !== -1) {
      recordMergedPair(iosIdx, playIdx)
      matchedCount++
    }
  }

  // Tier 1: Unconditional 1:1 single-app cross-platform merge
  if (iosApps.length === 1 && playApps.length === 1 && !matchedIos.has(0) && !matchedPlay.has(0)) {
    recordMergedPair(0, 0)
    matchedCount++
  }

  // Tier 2A: Exact normalized full title match
  for (let i = 0; i < iosApps.length; i++) {
    if (matchedIos.has(i)) continue
    const iosNorm = normalizeFullAppTitle(iosApps[i]?.trackName ?? '')
    if (iosNorm.length < 2) continue

    const playIdx = playApps.findIndex(
      (playApp, j) => !matchedPlay.has(j) && normalizeFullAppTitle(playApp.trackName) === iosNorm
    )
    if (playIdx !== -1) {
      recordMergedPair(i, playIdx)
      matchedCount++
    }
  }

  // Tier 2B: Exact main title (before marketing subtitle) match
  for (let i = 0; i < iosApps.length; i++) {
    if (matchedIos.has(i)) continue
    const iosMain = normalizeMainAppTitle(iosApps[i]?.trackName ?? '')
    if (iosMain.length < 2) continue

    const playIdx = playApps.findIndex(
      (playApp, j) => !matchedPlay.has(j) && normalizeMainAppTitle(playApp.trackName) === iosMain
    )
    if (playIdx !== -1) {
      recordMergedPair(i, playIdx)
      matchedCount++
    }
  }

  // Remaining unmatched App Store & Google Play apps
  for (let i = 0; i < iosApps.length; i++) {
    if (matchedIos.has(i)) continue
    const iosApp = iosApps[i]
    if (!iosApp) continue
    const count = iosApp.totalRatings > 0 && iosApp.weightedRating > 0 ? iosApp.totalRatings : 0
    mergedEntries.push({
      app: wrapUnmatchedApp(iosApp, 'appstore'),
      rawWeightedSum: count * iosApp.weightedRating,
      rawRatingCount: count,
    })
  }

  for (let j = 0; j < playApps.length; j++) {
    if (matchedPlay.has(j)) continue
    const playApp = playApps[j]
    if (!playApp) continue
    const count = playApp.totalRatings > 0 && playApp.weightedRating > 0 ? playApp.totalRatings : 0
    mergedEntries.push({
      app: wrapUnmatchedApp(playApp, 'playstore'),
      rawWeightedSum: count * playApp.weightedRating,
      rawRatingCount: count,
    })
  }

  // Sort deterministically: totalRatings desc, latest update desc, trackId asc
  mergedEntries.sort((a, b) => {
    if (b.app.totalRatings !== a.app.totalRatings) {
      return b.app.totalRatings - a.app.totalRatings
    }
    const tsDiff =
      parseTimestamp(b.app.currentVersionReleaseDate) -
      parseTimestamp(a.app.currentVersionReleaseDate)
    if (tsDiff !== 0) {
      return tsDiff
    }
    return String(a.app.trackId).localeCompare(String(b.app.trackId))
  })

  const unifiedApps = mergedEntries.map(e => e.app)

  let totalRatings = 0
  let weightedSum = 0
  const allPlatforms = new Set<AppPlatform>()
  let sinceYear: number | undefined
  const genreStats = new Map<string, { count: number; ratings: number; firstSeen: number }>()

  mergedEntries.forEach((entry, idx) => {
    totalRatings += entry.rawRatingCount
    weightedSum += entry.rawWeightedSum

    for (const p of entry.app.platforms) {
      allPlatforms.add(p)
    }
    if (
      entry.app.releaseYear !== undefined &&
      (sinceYear === undefined || entry.app.releaseYear < sinceYear)
    ) {
      sinceYear = entry.app.releaseYear
    }
    const prev = genreStats.get(entry.app.primaryGenreName)
    if (!prev) {
      genreStats.set(entry.app.primaryGenreName, {
        count: 1,
        ratings: entry.app.totalRatings,
        firstSeen: idx,
      })
    } else {
      prev.count += 1
      prev.ratings += entry.app.totalRatings
    }
  })

  let topGenre = 'Apps'
  let bestGenreStat: { count: number; ratings: number; firstSeen: number } | undefined
  for (const [genre, stat] of genreStats.entries()) {
    if (
      !bestGenreStat ||
      stat.count > bestGenreStat.count ||
      (stat.count === bestGenreStat.count && stat.ratings > bestGenreStat.ratings) ||
      (stat.count === bestGenreStat.count &&
        stat.ratings === bestGenreStat.ratings &&
        stat.firstSeen < bestGenreStat.firstSeen)
    ) {
      topGenre = genre
      bestGenreStat = stat
    }
  }

  const countriesQueried: string[] = []
  for (const c of [...appStore.countriesQueried, ...playStore.countriesQueried]) {
    const lower = c.toLowerCase()
    if (!countriesQueried.includes(lower)) {
      countriesQueried.push(lower)
    }
  }

  const developerName =
    (appStore.totalApps > 0 ? appStore.developerName : undefined) ||
    (playStore.totalApps > 0 ? playStore.developerName : undefined) ||
    'Mobile Developer'

  return {
    store: 'unified',
    developerName,
    totalApps: unifiedApps.length,
    weightedRating: totalRatings > 0 ? roundToOneDecimal(weightedSum / totalRatings) : 0,
    totalRatings,
    storeCounts: {
      appStore: appStore.totalApps,
      playStore: playStore.totalApps,
      matched: matchedCount,
    },
    topGenre,
    platforms: ALL_PLATFORM_ORDER.filter(p => allPlatforms.has(p)),
    sinceYear,
    countriesQueried,
    apps: unifiedApps,
  }
}
