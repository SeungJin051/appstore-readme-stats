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

function splitPairEntries(raw?: string | string[]): string[] {
  if (!raw) return []
  const items = Array.isArray(raw) ? raw : String(raw).split(/[\s,]+/)
  return items.map(s => String(s).trim()).filter(Boolean)
}

/**
 * Parses comma/whitespace-separated `pair_apps` entries (`6473753684=com.anthropic.claude`
 * or `com.anthropic.claude=6473753684`) with strict Zod validation.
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
    const eqIndex = entry.indexOf('=')
    if (eqIndex <= 0 || eqIndex === entry.length - 1 || entry.indexOf('=', eqIndex + 1) !== -1) {
      throw new z.ZodError([
        {
          code: 'custom',
          path: ['pairApps'],
          message: `Invalid pair_apps entry "${entry}" (expected "appStoreId=playPackageId", e.g. 6473753684=com.anthropic.claude)`,
        },
      ])
    }

    const left = entry.slice(0, eqIndex).trim()
    const right = entry.slice(eqIndex + 1).trim()

    let appStoreId: string
    let playAppId: string
    if (APPLE_NUMERIC_ID_REGEX.test(left) && isValidPlayPackageId(right)) {
      appStoreId = left
      playAppId = right
    } else if (isValidPlayPackageId(left) && APPLE_NUMERIC_ID_REGEX.test(right)) {
      appStoreId = right
      playAppId = left
    } else {
      throw new z.ZodError([
        {
          code: 'custom',
          path: ['pairApps'],
          message: `Invalid pair_apps entry "${entry}" (must pair one numeric App Store ID with one valid Google Play package name)`,
        },
      ])
    }

    if (!usedApple.has(appStoreId) && !usedPlay.has(playAppId)) {
      usedApple.add(appStoreId)
      usedPlay.add(playAppId)
      pairs.push({ appStoreId, playAppId })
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
