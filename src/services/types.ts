export type StoreKind = 'appstore' | 'playstore' | 'unified'

export type ApplePlatform = 'iPhone' | 'iPad' | 'Mac' | 'Vision'
export type AndroidPlatform = 'Android' | 'WearOS' | 'AndroidTV'
export type AppPlatform = ApplePlatform | AndroidPlatform

export const APPLE_PLATFORM_ORDER: ApplePlatform[] = ['iPhone', 'iPad', 'Mac', 'Vision']
export const ANDROID_PLATFORM_ORDER: AndroidPlatform[] = ['Android', 'WearOS', 'AndroidTV']
export const ALL_PLATFORM_ORDER: AppPlatform[] = [
  ...APPLE_PLATFORM_ORDER,
  ...ANDROID_PLATFORM_ORDER,
]

export interface StoreAppMetric {
  rating: number
  ratings: number
  version?: string
  minimumOsVersion?: string
  installsText?: string
}

export interface StoreMetricBreakdown {
  appStore?: StoreAppMetric
  playStore?: StoreAppMetric
}

export interface AggregatedApp {
  /** Storefront origin (defaults to 'appstore' when omitted for backward compatibility) */
  store?: StoreKind
  /** Numeric App Store trackId, Google Play package name, or paired unified key */
  trackId: number | string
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
  /** Compact Google Play downloads string (e.g. "50M+"), rendered only when showDownloads is enabled */
  installsText?: string
  /** Numeric lower-bound install count from Google Play (used for opt-in portfolio totals) */
  minInstalls?: number
  /** Per-store breakdown populated when apps from App Store & Google Play are merged in unified mode */
  storeMetrics?: StoreMetricBreakdown
  platforms: AppPlatform[]
  countriesFound: string[]
}

export interface UnifiedStoreCounts {
  appStore: number
  playStore: number
  matched: number
}

export interface PortfolioSummary {
  /** Storefront origin (defaults to 'appstore' when omitted for backward compatibility) */
  store?: StoreKind
  developerName: string
  totalApps: number
  weightedRating: number
  totalRatings: number
  /** Aggregated lower-bound downloads across Google Play apps (rendered only when showDownloads is enabled) */
  totalInstalls?: number
  /** Store breakdown metadata populated for unified cross-platform portfolios */
  storeCounts?: UnifiedStoreCounts
  topGenre: string
  platforms: AppPlatform[]
  sinceYear?: number
  countriesQueried: string[]
  apps: AggregatedApp[]
}

export function resolveStoreKind(store?: StoreKind): StoreKind {
  return store ?? 'appstore'
}
