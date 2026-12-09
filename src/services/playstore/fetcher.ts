import type { AggregatedApp, PortfolioSummary } from '@/services/types'
import { parsePlayAppDetailsHtml, parsePlayDeveloperHtml } from './parser'
import { isNumericPlayDeveloperId, MAX_PLAY_APPS_INPUT, type PlayStoreInput } from './schema'

const PLAY_STORE_ORIGIN = 'https://play.google.com'
const MAX_CONCURRENT_PLAY_REQUESTS = 3
const MAX_RETRY_AFTER_MS = 5000
const MAX_PLAY_HTML_BYTES = 3 * 1024 * 1024

export interface PlayFetchOptions {
  fetchImpl?: typeof fetch
  sleepImpl?: (ms: number) => Promise<void>
  timeoutMs?: number
  maxRetries?: number
}

class NonRetryablePlayStoreError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'NonRetryablePlayStoreError'
    this.status = status
  }
}

export function buildPlayAppDetailsUrl(packageId: string, country = 'us', lang = 'en'): string {
  return `${PLAY_STORE_ORIGIN}/store/apps/details?id=${encodeURIComponent(packageId)}&gl=${encodeURIComponent(country.toLowerCase())}&hl=${encodeURIComponent(lang)}`
}

export function buildPlayDeveloperUrl(developer: string, country = 'us', lang = 'en'): string {
  const trimmed = developer.trim()
  const segment = isNumericPlayDeveloperId(trimmed) ? 'dev' : 'developer'
  return `${PLAY_STORE_ORIGIN}/store/apps/${segment}?id=${encodeURIComponent(trimmed)}&gl=${encodeURIComponent(country.toLowerCase())}&hl=${encodeURIComponent(lang)}`
}

function assertPlayStoreUrl(url: string): void {
  const parsed = new URL(url)
  if (parsed.origin !== PLAY_STORE_ORIGIN) {
    throw new NonRetryablePlayStoreError(`Disallowed Google Play origin: ${parsed.origin}`)
  }
}

function computeRetryDelayMs(attempt: number, retryAfterHeader?: string | null): number {
  if (retryAfterHeader) {
    const seconds = Number(retryAfterHeader.trim())
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(Math.round(seconds * 1000), MAX_RETRY_AFTER_MS)
    }
  }
  const baseMs = 400 * 2 ** attempt
  const jitter = 0.75 + Math.random() * 0.5
  return Math.round(baseMs * jitter)
}

async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  const contentLength = response.headers.get('content-length')
  if (contentLength) {
    const declared = Number(contentLength)
    if (Number.isFinite(declared) && declared > maxBytes) {
      await response.body?.cancel().catch(() => undefined)
      throw new NonRetryablePlayStoreError('Google Play response exceeded maximum HTML size limit')
    }
  }

  const buffer = await response.arrayBuffer()
  if (buffer.byteLength > maxBytes) {
    throw new NonRetryablePlayStoreError('Google Play response exceeded maximum HTML size limit')
  }
  return new TextDecoder('utf-8').decode(buffer)
}

async function fetchPlayHtml(
  url: string,
  options: Required<PlayFetchOptions>
): Promise<string | null> {
  assertPlayStoreUrl(url)
  let lastError: unknown

  for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
    try {
      const response = await options.fetchImpl(url, {
        headers: {
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'User-Agent':
            'appstore-readme-stats/1.2 (+https://github.com/SeungJin051/appstore-readme-stats)',
        },
        signal: AbortSignal.timeout(options.timeoutMs),
      })

      if (response.status === 404) {
        await response.body?.cancel().catch(() => undefined)
        return null
      }

      if (response.status === 429 || response.status >= 500) {
        const retryAfter = response.headers.get('retry-after')
        await response.body?.cancel().catch(() => undefined)
        lastError = new Error(`Google Play HTTP ${response.status}`)
        if (attempt < options.maxRetries) {
          await options.sleepImpl(computeRetryDelayMs(attempt, retryAfter))
          continue
        }
        throw lastError
      }

      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined)
        throw new NonRetryablePlayStoreError(`Google Play HTTP ${response.status}`, response.status)
      }

      return await readBoundedText(response, MAX_PLAY_HTML_BYTES)
    } catch (error) {
      if (error instanceof NonRetryablePlayStoreError) {
        throw error
      }
      lastError = error
      if (attempt < options.maxRetries) {
        await options.sleepImpl(computeRetryDelayMs(attempt))
        continue
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to fetch Google Play Store page')
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let nextIndex = 0

  async function consume(): Promise<void> {
    while (nextIndex < items.length) {
      const current = nextIndex++
      const item = items[current]
      if (item !== undefined) {
        results[current] = await worker(item, current)
      }
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => consume())
  await Promise.all(workers)
  return results
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

function parseTimestamp(isoDate?: string): number {
  if (!isoDate) return 0
  const parsed = Date.parse(isoDate)
  return Number.isNaN(parsed) ? 0 : parsed
}

/**
 * Pure aggregation helper for parsed Google Play apps.
 * Note: Unlike Apple App Store, Google Play ratings/installs are global; never sum across multiple `gl` countries.
 */
export function aggregatePlayStoreApps(
  apps: AggregatedApp[],
  options: {
    developerName?: string
    country: string
    preferredOrder?: string[]
  }
): PortfolioSummary {
  const deduped = new Map<string, AggregatedApp>()
  for (const app of apps) {
    const key = String(app.trackId)
    if (!deduped.has(key)) {
      deduped.set(key, app)
    }
  }

  const uniqueApps = Array.from(deduped.values())
  const preferredOrderMap = new Map<string, number>()
  options.preferredOrder?.forEach((id, idx) => preferredOrderMap.set(id, idx))

  const honorPreferredOrder =
    preferredOrderMap.size > 0 &&
    uniqueApps.length <= 2 &&
    uniqueApps.every(app => preferredOrderMap.has(String(app.trackId)))

  uniqueApps.sort((a, b) => {
    if (honorPreferredOrder) {
      return (
        (preferredOrderMap.get(String(a.trackId)) ?? 0) -
        (preferredOrderMap.get(String(b.trackId)) ?? 0)
      )
    }
    if (b.totalRatings !== a.totalRatings) {
      return b.totalRatings - a.totalRatings
    }
    if ((b.minInstalls ?? 0) !== (a.minInstalls ?? 0)) {
      return (b.minInstalls ?? 0) - (a.minInstalls ?? 0)
    }
    const tsDiff =
      parseTimestamp(b.currentVersionReleaseDate) - parseTimestamp(a.currentVersionReleaseDate)
    if (tsDiff !== 0) {
      return tsDiff
    }
    return String(a.trackId).localeCompare(String(b.trackId))
  })

  let totalRatings = 0
  let weightedSum = 0
  let totalInstalls = 0
  let hasInstalls = false
  let sinceYear: number | undefined
  const genreStats = new Map<string, { count: number; ratings: number; firstSeen: number }>()

  uniqueApps.forEach((app, idx) => {
    if (app.totalRatings > 0 && app.weightedRating > 0) {
      totalRatings += app.totalRatings
      weightedSum += app.weightedRating * app.totalRatings
    }
    if (typeof app.minInstalls === 'number' && app.minInstalls > 0) {
      totalInstalls += app.minInstalls
      hasInstalls = true
    }
    if (app.releaseYear !== undefined && (sinceYear === undefined || app.releaseYear < sinceYear)) {
      sinceYear = app.releaseYear
    }
    const prev = genreStats.get(app.primaryGenreName)
    if (!prev) {
      genreStats.set(app.primaryGenreName, {
        count: 1,
        ratings: app.totalRatings,
        firstSeen: idx,
      })
    } else {
      prev.count += 1
      prev.ratings += app.totalRatings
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

  const developerName =
    options.developerName?.trim() || uniqueApps[0]?.artistName || 'Google Play Developer'

  return {
    store: 'playstore',
    developerName,
    totalApps: uniqueApps.length,
    weightedRating: totalRatings > 0 ? roundToOneDecimal(weightedSum / totalRatings) : 0,
    totalRatings,
    totalInstalls: hasInstalls ? totalInstalls : undefined,
    topGenre,
    platforms: ['Android'],
    sinceYear,
    countriesQueried: [options.country.toLowerCase()],
    apps: uniqueApps,
  }
}

/**
 * Fetches and aggregates Google Play portfolio data from public listing HTML pages with bounded concurrency.
 */
export async function fetchPlayPortfolioSummary(
  input: PlayStoreInput,
  options: PlayFetchOptions = {}
): Promise<PortfolioSummary> {
  const resolvedOptions: Required<PlayFetchOptions> = {
    fetchImpl: options.fetchImpl ?? fetch,
    sleepImpl: options.sleepImpl ?? (ms => new Promise(resolve => setTimeout(resolve, ms))),
    timeoutMs: options.timeoutMs ?? 8000,
    maxRetries: options.maxRetries ?? 2,
  }

  const excludedSet = new Set(input.playExcludeApps)
  const explicitApps = input.playApps.filter(pkg => !excludedSet.has(pkg))
  const targetPackages: string[] = []
  const seenPackages = new Set<string>()
  const addPackage = (pkg: string, limit: number) => {
    if (!excludedSet.has(pkg) && !seenPackages.has(pkg) && targetPackages.length < limit) {
      seenPackages.add(pkg)
      targetPackages.push(pkg)
    }
  }

  let primaryDeveloperName: string | undefined

  if (input.playDeveloper) {
    const devUrl = buildPlayDeveloperUrl(input.playDeveloper, input.playCountry, input.playLang)
    const devHtml = await fetchPlayHtml(devUrl, resolvedOptions)
    if (devHtml) {
      const parsedDev = parsePlayDeveloperHtml(devHtml)
      if (parsedDev.developerName) {
        primaryDeveloperName = parsedDev.developerName
      }
      const explicitSet = new Set(explicitApps)
      const devOnlyCapacity = Math.max(0, MAX_PLAY_APPS_INPUT - explicitSet.size)
      let devOnlyAdded = 0
      for (const pkg of parsedDev.packageIds) {
        if (explicitSet.has(pkg)) {
          addPackage(pkg, MAX_PLAY_APPS_INPUT)
        } else if (devOnlyAdded < devOnlyCapacity) {
          const before = targetPackages.length
          addPackage(pkg, MAX_PLAY_APPS_INPUT)
          if (targetPackages.length > before) {
            devOnlyAdded++
          }
        }
      }
    }
  }

  for (const pkg of explicitApps) {
    addPackage(pkg, MAX_PLAY_APPS_INPUT)
  }

  if (targetPackages.length === 0) {
    return aggregatePlayStoreApps([], {
      developerName: primaryDeveloperName ?? input.playDeveloper,
      country: input.playCountry,
    })
  }

  const fetchedApps = await runWithConcurrency(
    targetPackages,
    MAX_CONCURRENT_PLAY_REQUESTS,
    async pkg => {
      const url = buildPlayAppDetailsUrl(pkg, input.playCountry, input.playLang)
      const html = await fetchPlayHtml(url, resolvedOptions)
      if (!html) return null
      return parsePlayAppDetailsHtml(pkg, html, { country: input.playCountry })
    }
  )

  const validApps = fetchedApps.filter((app): app is AggregatedApp => app !== null)

  return aggregatePlayStoreApps(validApps, {
    developerName: primaryDeveloperName,
    country: input.playCountry,
    preferredOrder: input.playDeveloper ? undefined : input.playApps,
  })
}
