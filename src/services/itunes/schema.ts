import { z } from 'zod'
import { DEFAULT_THEME, isThemeName, type ThemeName } from '@/themes'

export const MAX_COUNTRIES = 5
export const MAX_APPS_INPUT = 15
export const MAX_DOCK_ICONS = 6

export const HIDE_OPTIONS = ['ratings', 'reviews', 'genre', 'since'] as const
export type HideOption = (typeof HIDE_OPTIONS)[number]

const NUMERIC_ID_REGEX = /^\d+$/
const COUNTRY_CODE_REGEX = /^[a-z]{2}$/

function splitCommaList(value: string | string[] | undefined): string[] {
  if (!value) return []
  const items = Array.isArray(value) ? value : value.split(/[\s,]+/)
  return items.map(s => s.trim()).filter(Boolean)
}

function dedupePreserveOrder<T>(items: T[]): T[] {
  const seen = new Set<T>()
  const result: T[] = []
  for (const item of items) {
    if (!seen.has(item)) {
      seen.add(item)
      result.push(item)
    }
  }
  return result
}

export interface RawPortfolioInput {
  artistId?: string
  apps?: string | string[]
  excludeApps?: string | string[]
  countries?: string | string[]
  themes?: string | string[]
  title?: string
  hide?: string | string[]
}

export const PortfolioInputSchema = z
  .object({
    artistId: z
      .string()
      .trim()
      .optional()
      .transform(v => (v === '' ? undefined : v))
      .refine(v => v === undefined || NUMERIC_ID_REGEX.test(v), {
        message: 'artistId must be a numeric Apple developer ID',
      }),
    apps: z
      .array(
        z.string().regex(NUMERIC_ID_REGEX, {
          message: 'Each app ID must be numeric (e.g. 123456789)',
        })
      )
      .max(MAX_APPS_INPUT, {
        message: `At most ${MAX_APPS_INPUT} app IDs are supported`,
      }),
    excludeApps: z
      .array(
        z.string().regex(NUMERIC_ID_REGEX, {
          message: 'Each excluded app ID must be numeric (e.g. 123456789)',
        })
      )
      .max(50, {
        message: 'At most 50 excluded app IDs are supported',
      }),
    countries: z
      .array(
        z.string().regex(COUNTRY_CODE_REGEX, {
          message: 'Each country must be a 2-letter ISO code (e.g. us, kr, jp)',
        })
      )
      .min(1)
      .max(MAX_COUNTRIES, {
        message: `At most ${MAX_COUNTRIES} countries can be queried in parallel`,
      }),
    themes: z
      .array(
        z.string().refine((v): v is ThemeName => isThemeName(v), {
          message: 'Unsupported theme name',
        })
      )
      .min(1),
    title: z
      .string()
      .trim()
      .max(80, { message: 'title must be 80 characters or fewer' })
      .optional()
      .transform(v => (v === '' ? undefined : v)),
    hide: z.array(z.enum(HIDE_OPTIONS)),
  })
  .refine(data => Boolean(data.artistId) || data.apps.length > 0, {
    message: 'Provide at least one of artistId or apps',
  })

export type PortfolioInput = z.infer<typeof PortfolioInputSchema>

export function parsePortfolioInput(raw: RawPortfolioInput): PortfolioInput {
  const normalizedApps = dedupePreserveOrder(splitCommaList(raw.apps))
  const excludeApps = dedupePreserveOrder(splitCommaList(raw.excludeApps))
  const rawCountries = dedupePreserveOrder(splitCommaList(raw.countries).map(c => c.toLowerCase()))
  const countries = rawCountries.length > 0 ? rawCountries : ['us']

  const rawThemes = dedupePreserveOrder(splitCommaList(raw.themes).map(t => t.toLowerCase()))
  const themes = rawThemes.length > 0 ? rawThemes : [DEFAULT_THEME, 'github-dark']

  const hide = dedupePreserveOrder(splitCommaList(raw.hide).map(h => h.toLowerCase()))

  return PortfolioInputSchema.parse({
    artistId: raw.artistId,
    apps: normalizedApps,
    excludeApps,
    countries,
    themes,
    title: raw.title,
    hide,
  })
}

export const ItunesArtistRecordSchema = z.object({
  wrapperType: z.literal('artist'),
  artistId: z.number().optional(),
  artistName: z.string().min(1),
  primaryGenreName: z.string().optional(),
})

export const ItunesSoftwareRecordSchema = z.object({
  wrapperType: z.enum(['software', 'track']),
  kind: z.enum(['software', 'mac-software']),
  trackId: z.number().int().positive(),
  trackName: z.string().min(1),
  artistId: z.number().optional(),
  artistName: z.string().optional(),
  sellerName: z.string().optional(),
  artworkUrl100: z.string().url().optional(),
  artworkUrl512: z.string().url().optional(),
  artworkUrl60: z.string().url().optional(),
  primaryGenreName: z.string().optional(),
  genres: z.array(z.string()).optional(),
  version: z.string().optional(),
  minimumOsVersion: z.string().optional(),
  releaseDate: z.string().optional(),
  currentVersionReleaseDate: z.string().optional(),
  averageUserRating: z.number().min(0).max(5).optional(),
  averageUserRatingForCurrentVersion: z.number().min(0).max(5).optional(),
  userRatingCount: z.number().int().nonnegative().optional(),
  userRatingCountForCurrentVersion: z.number().int().nonnegative().optional(),
  supportedDevices: z.array(z.string()).optional(),
  formattedPrice: z.string().optional(),
  languageCodesISO2A: z.array(z.string()).optional(),
  fileSizeBytes: z.union([z.string(), z.number()]).optional(),
})

export type ItunesArtistRecord = z.infer<typeof ItunesArtistRecordSchema>
export type ItunesSoftwareRecord = z.infer<typeof ItunesSoftwareRecordSchema>

export const ItunesLookupResponseSchema = z.object({
  resultCount: z.number().int().nonnegative(),
  results: z.array(z.unknown()),
})

export type ItunesLookupResponse = z.infer<typeof ItunesLookupResponseSchema>
