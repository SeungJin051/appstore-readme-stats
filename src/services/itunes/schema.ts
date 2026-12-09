import * as z from 'zod'
import {
  MAX_APPS_INPUT,
  MAX_COUNTRIES,
  MAX_DOCK_ICONS,
  MAX_EXCLUDE_APPS_INPUT,
} from '@/shared/constants'
import { DEFAULT_THEME, isThemeName, type ThemeName } from '@/themes'

export { MAX_APPS_INPUT, MAX_COUNTRIES, MAX_DOCK_ICONS, MAX_EXCLUDE_APPS_INPUT }

export const HIDE_OPTIONS = ['ratings', 'reviews', 'genre', 'since'] as const
export type HideOption = (typeof HIDE_OPTIONS)[number]

const NUMERIC_ID_REGEX = /^[1-9]\d{0,14}$/
const COUNTRY_CODE_REGEX = /^[a-z]{2}$/

function splitCommaList(value: string | string[] | undefined): string[] {
  if (!value) return []
  const items = Array.isArray(value) ? value : String(value).split(/[\s,]+/)
  return items.map(s => String(s).trim()).filter(Boolean)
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

const httpsUrlOptional = z
  .string()
  .url()
  .refine(value => /^https:\/\//i.test(value), { message: 'Artwork URL must use https://' })
  .optional()
  .catch(undefined)

const optionalNonEmptyString = z.string().min(1).optional().catch(undefined)

export interface RawPortfolioInput {
  artistId?: string
  apps?: string | string[]
  excludeApps?: string | string[]
  countries?: string | string[]
  themes?: string | string[]
  title?: string
  hide?: string | string[]
}

export const PortfolioBaseSchema = z.object({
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
    .max(MAX_EXCLUDE_APPS_INPUT, {
      message: `At most ${MAX_EXCLUDE_APPS_INPUT} excluded app IDs are supported`,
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
    .transform(v => v.replace(/[\r\n]+/g, ' ').trim())
    .refine(v => v.length <= 80, { message: 'title must be 80 characters or fewer' })
    .optional()
    .transform(v => (v === '' ? undefined : v)),
  hide: z.array(z.enum(HIDE_OPTIONS)),
})

export const PortfolioInputSchema = PortfolioBaseSchema.refine(
  data => Boolean(data.artistId) || data.apps.length > 0,
  {
    message: 'Provide at least one of artistId or apps',
  }
)

export type PortfolioInput = z.infer<typeof PortfolioBaseSchema>

export function normalizeRawPortfolioInput(raw: RawPortfolioInput) {
  const normalizedApps = dedupePreserveOrder(splitCommaList(raw.apps))
  const excludeApps = dedupePreserveOrder(splitCommaList(raw.excludeApps))
  const rawCountries = dedupePreserveOrder(splitCommaList(raw.countries).map(c => c.toLowerCase()))
  const countries = rawCountries.length > 0 ? rawCountries : ['us']

  const rawThemes = dedupePreserveOrder(splitCommaList(raw.themes).map(t => t.toLowerCase()))
  const themes = rawThemes.length > 0 ? rawThemes : [DEFAULT_THEME]

  const hide = dedupePreserveOrder(splitCommaList(raw.hide).map(h => h.toLowerCase()))

  return {
    artistId: raw.artistId,
    apps: normalizedApps,
    excludeApps,
    countries,
    themes,
    title: raw.title,
    hide,
  }
}

export function parsePortfolioInput(raw: RawPortfolioInput): PortfolioInput {
  return PortfolioInputSchema.parse(normalizeRawPortfolioInput(raw))
}

export const ItunesArtistRecordSchema = z.object({
  wrapperType: z.literal('artist'),
  artistId: z.number().optional().catch(undefined),
  artistName: z.string().min(1),
  primaryGenreName: optionalNonEmptyString,
})

export const ItunesSoftwareRecordSchema = z.object({
  wrapperType: z.enum(['software', 'track']),
  kind: z.enum(['software', 'mac-software']),
  trackId: z.number().int().positive(),
  trackName: z.string().min(1),
  artistId: z.number().optional().catch(undefined),
  artistName: optionalNonEmptyString,
  sellerName: optionalNonEmptyString,
  artworkUrl100: httpsUrlOptional,
  artworkUrl512: httpsUrlOptional,
  artworkUrl60: httpsUrlOptional,
  primaryGenreName: optionalNonEmptyString,
  genres: z.array(z.string()).optional().catch(undefined),
  version: optionalNonEmptyString,
  minimumOsVersion: optionalNonEmptyString,
  releaseDate: optionalNonEmptyString,
  currentVersionReleaseDate: optionalNonEmptyString,
  averageUserRating: z.number().min(0).max(5).optional().catch(undefined),
  userRatingCount: z.number().int().nonnegative().optional().catch(undefined),
  supportedDevices: z.array(z.string()).optional().catch(undefined),
})

export type ItunesArtistRecord = z.infer<typeof ItunesArtistRecordSchema>
export type ItunesSoftwareRecord = z.infer<typeof ItunesSoftwareRecordSchema>

export const ItunesLookupResponseSchema = z.object({
  resultCount: z.number().int().nonnegative(),
  results: z.array(z.unknown()),
})

export type ItunesLookupResponse = z.infer<typeof ItunesLookupResponseSchema>
