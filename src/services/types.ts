export type StoreKind = 'appstore' | 'playstore'

export type ApplePlatform = 'iPhone' | 'iPad' | 'Mac' | 'Vision'
export type AndroidPlatform = 'Android' | 'WearOS' | 'AndroidTV'
export type AppPlatform = ApplePlatform | AndroidPlatform

export const APPLE_PLATFORM_ORDER: ApplePlatform[] = ['iPhone', 'iPad', 'Mac', 'Vision']
export const ANDROID_PLATFORM_ORDER: AndroidPlatform[] = ['Android', 'WearOS', 'AndroidTV']
export const ALL_PLATFORM_ORDER: AppPlatform[] = [
  ...APPLE_PLATFORM_ORDER,
  ...ANDROID_PLATFORM_ORDER,
]

export interface AggregatedApp {
  /** Storefront origin (defaults to 'appstore' when omitted for backward compatibility) */
  store?: StoreKind
  /** Numeric App Store trackId or Google Play package name (e.g. com.anthropic.claude) */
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
  platforms: AppPlatform[]
  countriesFound: string[]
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
  topGenre: string
  platforms: AppPlatform[]
  sinceYear?: number
  countriesQueried: string[]
  apps: AggregatedApp[]
}

export function resolveStoreKind(store?: StoreKind): StoreKind {
  return store ?? 'appstore'
}
