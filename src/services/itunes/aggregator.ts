import {
  ItunesArtistRecordSchema,
  ItunesLookupResponseSchema,
  ItunesSoftwareRecordSchema,
  type ItunesSoftwareRecord,
  type PortfolioInput,
} from './schema'

export type ApplePlatform = 'iPhone' | 'iPad' | 'Mac' | 'Vision'

const PLATFORM_ORDER: ApplePlatform[] = ['iPhone', 'iPad', 'Mac', 'Vision']

export interface AggregatedApp {
  trackId: number
  trackName: string
  artistName: string
  primaryGenreName: string
  artworkUrl100: string
  iconDataUri?: string
  version: string
  minimumOsVersion?: string
  releaseDate?: string
  releaseYear?: number
  currentVersionReleaseDate?: string
  weightedRating: number
  totalRatings: number
  platforms: ApplePlatform[]
  countriesFound: string[]
}

export interface PortfolioSummary {
  developerName: string
  totalApps: number
  weightedRating: number
  totalRatings: number
  topGenre: string
  platforms: ApplePlatform[]
  sinceYear?: number
  countriesQueried: string[]
  apps: AggregatedApp[]
}

export interface StorefrontPayload {
  country: string
  results: unknown[]
}

export interface FetchOptions {
  fetchImpl?: typeof fetch
  sleepImpl?: (ms: number) => Promise<void>
  timeoutMs?: number
  maxRetries?: number
}

const ITUNES_LOOKUP_BASE = 'https://itunes.apple.com/lookup'

export function extractPlatforms(
  supportedDevices?: string[],
  kind?: 'software' | 'mac-software'
): ApplePlatform[] {
  const found = new Set<ApplePlatform>()

  if (kind === 'mac-software') {
    found.add('Mac')
  }

  for (const device of supportedDevices ?? []) {
    const lower = device.toLowerCase()
    if (lower.includes('iphone')) {
      found.add('iPhone')
    } else if (lower.includes('ipad')) {
      found.add('iPad')
    } else if (lower.includes('mac')) {
      found.add('Mac')
    } else if (lower.includes('vision') || lower.includes('realitydevice')) {
      found.add('Vision')
    }
  }

  if (found.size === 0) {
    found.add('iPhone')
  }

  return PLATFORM_ORDER.filter(p => found.has(p))
}

function parseReleaseYear(isoDate?: string): number | undefined {
  if (!isoDate) return undefined
  const match = /^(\d{4})/.exec(isoDate)
  if (!match) return undefined
  const year = Number(match[1])
  return Number.isFinite(year) && year >= 2008 && year <= 2100 ? year : undefined
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

function parseTimestamp(isoDate?: string): number {
  if (!isoDate) return 0
  const parsed = Date.parse(isoDate)
  return Number.isNaN(parsed) ? 0 : parsed
}

interface InternalAppAccumulator {
  trackId: number
  trackName: string
  artistName: string
  primaryGenreName: string
  artworkUrl100: string
  version: string
  minimumOsVersion?: string
  releaseDate?: string
  releaseYear?: number
  currentVersionReleaseDate?: string
  platforms: Set<ApplePlatform>
  countriesSeen: Set<string>
  ratingWeightedSum: number
  totalRatings: number
}

/**
 * Pure multi-country aggregation function (shared by Node Action and Browser Playground).
 * Handles Trap A (artist wrapperType at index 0) and Trap B (multi-country dedup + count-weighted average).
 */
export function aggregateStorefrontResults(
  payloads: StorefrontPayload[],
  options: { preferredAppOrder?: string[]; excludeApps?: string[] } = {}
): PortfolioSummary {
  let primaryArtistName: string | undefined
  const appMap = new Map<number, InternalAppAccumulator>()
  const countriesQueried: string[] = []
  const queriedSet = new Set<string>()
  const excludedTrackIds = new Set<number>(
    (options.excludeApps ?? []).map(id => Number(id)).filter(n => Number.isFinite(n))
  )

  for (const payload of payloads) {
    const country = payload.country.toLowerCase()
    if (!queriedSet.has(country)) {
      queriedSet.add(country)
      countriesQueried.push(country)
    }

    // Deduplicate trackId within a single country so hybrid artistId + apps queries never double-count ratings
    const seenTrackIdsInCountry = new Set<number>()

    for (const rawItem of payload.results) {
      // Trap A: Extract developer name from artist wrapperType (typically results[0] for artistId lookups)
      const artistParsed = ItunesArtistRecordSchema.safeParse(rawItem)
      if (artistParsed.success) {
        if (!primaryArtistName) {
          primaryArtistName = artistParsed.data.artistName
        }
        continue
      }

      // Filter strictly to software tracks
      const trackParsed = ItunesSoftwareRecordSchema.safeParse(rawItem)
      if (!trackParsed.success) {
        continue
      }

      const track: ItunesSoftwareRecord = trackParsed.data
      if (excludedTrackIds.has(track.trackId) || seenTrackIdsInCountry.has(track.trackId)) {
        continue
      }
      seenTrackIdsInCountry.add(track.trackId)

      const count = track.userRatingCount ?? 0
      const rating = track.averageUserRating ?? 0
      const platforms = extractPlatforms(track.supportedDevices, track.kind)
      const releaseYear = parseReleaseYear(track.releaseDate)
      const artworkUrl = track.artworkUrl100 ?? track.artworkUrl60 ?? track.artworkUrl512 ?? ''

      const existing = appMap.get(track.trackId)
      if (!existing) {
        const acc: InternalAppAccumulator = {
          trackId: track.trackId,
          trackName: track.trackName,
          artistName:
            track.artistName ?? track.sellerName ?? primaryArtistName ?? 'App Store Developer',
          primaryGenreName: track.primaryGenreName ?? track.genres?.[0] ?? 'Utilities',
          artworkUrl100: artworkUrl,
          version: track.version ?? '1.0',
          minimumOsVersion: track.minimumOsVersion,
          releaseDate: track.releaseDate,
          releaseYear,
          currentVersionReleaseDate: track.currentVersionReleaseDate ?? track.releaseDate,
          platforms: new Set(platforms),
          countriesSeen: new Set([country]),
          ratingWeightedSum: count > 0 && rating > 0 ? rating * count : 0,
          totalRatings: count > 0 ? count : 0,
        }
        appMap.set(track.trackId, acc)
      } else {
        // Trap B: Same trackId in another storefront — do NOT increment app count; merge platforms & weighted ratings
        if (!existing.countriesSeen.has(country)) {
          existing.countriesSeen.add(country)
          if (count > 0 && rating > 0) {
            existing.ratingWeightedSum += rating * count
            existing.totalRatings += count
          }
        }
        for (const p of platforms) {
          existing.platforms.add(p)
        }
        if (!existing.artworkUrl100 && artworkUrl) {
          existing.artworkUrl100 = artworkUrl
        }
        if (
          releaseYear !== undefined &&
          (existing.releaseYear === undefined || releaseYear < existing.releaseYear)
        ) {
          existing.releaseYear = releaseYear
          existing.releaseDate = track.releaseDate
        }
      }
    }
  }

  const preferredOrderMap = new Map<number, number>()
  options.preferredAppOrder?.forEach((id, idx) => {
    const num = Number(id)
    if (Number.isFinite(num)) {
      preferredOrderMap.set(num, idx)
    }
  })

  const aggregatedApps: AggregatedApp[] = Array.from(appMap.values()).map(acc => ({
    trackId: acc.trackId,
    trackName: acc.trackName,
    artistName: acc.artistName,
    primaryGenreName: acc.primaryGenreName,
    artworkUrl100: acc.artworkUrl100,
    version: acc.version,
    minimumOsVersion: acc.minimumOsVersion,
    releaseDate: acc.releaseDate,
    releaseYear: acc.releaseYear,
    currentVersionReleaseDate: acc.currentVersionReleaseDate,
    weightedRating:
      acc.totalRatings > 0 ? roundToOneDecimal(acc.ratingWeightedSum / acc.totalRatings) : 0,
    totalRatings: acc.totalRatings,
    platforms: PLATFORM_ORDER.filter(p => acc.platforms.has(p)),
    countriesFound: Array.from(acc.countriesSeen),
  }))

  // Sort apps: if explicit preferred order covers all apps (e.g. Spotlight apps=id1,id2), honor it;
  // otherwise rank by totalRatings desc, then latest update date desc.
  const honorPreferredOrder =
    preferredOrderMap.size > 0 &&
    aggregatedApps.length <= 2 &&
    aggregatedApps.every(app => preferredOrderMap.has(app.trackId))

  aggregatedApps.sort((a, b) => {
    if (honorPreferredOrder) {
      return (preferredOrderMap.get(a.trackId) ?? 0) - (preferredOrderMap.get(b.trackId) ?? 0)
    }
    if (b.totalRatings !== a.totalRatings) {
      return b.totalRatings - a.totalRatings
    }
    return parseTimestamp(b.currentVersionReleaseDate) - parseTimestamp(a.currentVersionReleaseDate)
  })

  // Portfolio-wide weighted average using unrounded per-app weighted sums
  let portfolioTotalRatings = 0
  let portfolioWeightedSum = 0
  const allPlatforms = new Set<ApplePlatform>()
  let sinceYear: number | undefined

  const genreStats = new Map<string, { count: number; ratings: number; firstSeen: number }>()

  let idx = 0
  for (const acc of appMap.values()) {
    portfolioTotalRatings += acc.totalRatings
    portfolioWeightedSum += acc.ratingWeightedSum
    for (const p of acc.platforms) {
      allPlatforms.add(p)
    }
    if (acc.releaseYear !== undefined && (sinceYear === undefined || acc.releaseYear < sinceYear)) {
      sinceYear = acc.releaseYear
    }
    const prev = genreStats.get(acc.primaryGenreName)
    if (!prev) {
      genreStats.set(acc.primaryGenreName, {
        count: 1,
        ratings: acc.totalRatings,
        firstSeen: idx,
      })
    } else {
      prev.count += 1
      prev.ratings += acc.totalRatings
    }
    idx += 1
  }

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

  const developerName = primaryArtistName ?? aggregatedApps[0]?.artistName ?? 'App Store Developer'

  return {
    developerName,
    totalApps: aggregatedApps.length,
    weightedRating:
      portfolioTotalRatings > 0
        ? roundToOneDecimal(portfolioWeightedSum / portfolioTotalRatings)
        : 0,
    totalRatings: portfolioTotalRatings,
    topGenre,
    platforms: PLATFORM_ORDER.filter(p => allPlatforms.has(p)),
    sinceYear,
    countriesQueried,
    apps: aggregatedApps,
  }
}

async function fetchItunesEndpoint(
  url: string,
  options: Required<FetchOptions>
): Promise<unknown[]> {
  let lastError: unknown

  for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
    try {
      const response = await options.fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(options.timeoutMs),
      })

      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(`iTunes Lookup HTTP ${response.status}`)
        if (attempt < options.maxRetries) {
          await options.sleepImpl(350 * 2 ** attempt)
          continue
        }
        throw lastError
      }

      if (!response.ok) {
        throw new Error(`iTunes Lookup HTTP ${response.status}`)
      }

      const json: unknown = await response.json()
      const parsed = ItunesLookupResponseSchema.safeParse(json)
      if (!parsed.success) {
        throw new Error('Unexpected iTunes Lookup response payload')
      }

      return parsed.data.results
    } catch (error) {
      lastError = error
      if (attempt < options.maxRetries) {
        await options.sleepImpl(350 * 2 ** attempt)
        continue
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to fetch iTunes Lookup API')
}

export function buildItunesLookupUrls(
  input: Pick<PortfolioInput, 'artistId' | 'apps'>,
  country: string
): string[] {
  const urls: string[] = []
  const cc = encodeURIComponent(country.toLowerCase())

  if (input.artistId) {
    urls.push(
      `${ITUNES_LOOKUP_BASE}?id=${encodeURIComponent(input.artistId)}&country=${cc}&entity=software&limit=50`
    )
  }

  if (input.apps.length > 0) {
    // Batch all individual app IDs in a single HTTP request per country to respect iTunes rate limits
    const ids = input.apps.map(id => encodeURIComponent(id)).join(',')
    urls.push(`${ITUNES_LOOKUP_BASE}?id=${ids}&country=${cc}&entity=software`)
  }

  return urls
}

/**
 * Fetches and aggregates App Store portfolio data across requested storefronts in parallel.
 */
export async function fetchPortfolioSummary(
  input: Pick<PortfolioInput, 'artistId' | 'apps' | 'countries'> & { excludeApps?: string[] },
  options: FetchOptions = {}
): Promise<PortfolioSummary> {
  const resolvedOptions: Required<FetchOptions> = {
    fetchImpl: options.fetchImpl ?? fetch,
    sleepImpl: options.sleepImpl ?? (ms => new Promise(resolve => setTimeout(resolve, ms))),
    timeoutMs: options.timeoutMs ?? 8000,
    maxRetries: options.maxRetries ?? 2,
  }

  const payloads = await Promise.all(
    input.countries.map(async country => {
      const urls = buildItunesLookupUrls(input, country)
      const batches = await Promise.all(urls.map(url => fetchItunesEndpoint(url, resolvedOptions)))
      return {
        country,
        results: batches.flat(),
      }
    })
  )

  return aggregateStorefrontResults(payloads, {
    preferredAppOrder: input.artistId ? undefined : input.apps,
    excludeApps: input.excludeApps,
  })
}
