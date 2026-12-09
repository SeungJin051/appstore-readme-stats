import * as z from 'zod'
import { MAX_APPS_INPUT, MAX_EXCLUDE_APPS_INPUT } from '@/shared/constants'

export const MAX_PLAY_APPS_INPUT = MAX_APPS_INPUT
export const MAX_PLAY_EXCLUDE_APPS_INPUT = MAX_EXCLUDE_APPS_INPUT

/** Strict Android applicationId / package name regex (at least two dot-separated segments) */
export const PLAY_PACKAGE_ID_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/
export const PLAY_NUMERIC_DEV_ID_REGEX = /^\d{6,25}$/
export const PLAY_COUNTRY_REGEX = /^[a-z]{2}$/
export const PLAY_LANG_REGEX = /^[a-z]{2}(?:-[a-zA-Z]{2,4})?$/

function splitCommaOrWhitespaceList(value: string | string[] | undefined): string[] {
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

export function isValidPlayPackageId(value: string): boolean {
  return value.length <= 150 && PLAY_PACKAGE_ID_REGEX.test(value)
}

export function isNumericPlayDeveloperId(value: string): boolean {
  return PLAY_NUMERIC_DEV_ID_REGEX.test(value.trim())
}

export interface RawPlayStoreInput {
  playDeveloper?: string
  playApps?: string | string[]
  playExcludeApps?: string | string[]
  playCountry?: string
  playLang?: string
}

export const PlayStoreInputSchema = z.object({
  playDeveloper: z
    .string()
    .trim()
    .transform(v => v.replace(/[\r\n]+/g, ' ').trim())
    .refine(v => v.length <= 100, {
      message: 'playDeveloper must be 100 characters or fewer',
    })
    .optional()
    .transform(v => (v === '' ? undefined : v)),
  playApps: z
    .array(
      z.string().refine(isValidPlayPackageId, {
        message: 'Each Google Play app ID must be a valid package name (e.g. com.anthropic.claude)',
      })
    )
    .max(MAX_PLAY_APPS_INPUT, {
      message: `At most ${MAX_PLAY_APPS_INPUT} Google Play app IDs are supported`,
    }),
  playExcludeApps: z
    .array(
      z.string().refine(isValidPlayPackageId, {
        message:
          'Each excluded Google Play app ID must be a valid package name (e.g. com.example.app)',
      })
    )
    .max(MAX_PLAY_EXCLUDE_APPS_INPUT, {
      message: `At most ${MAX_PLAY_EXCLUDE_APPS_INPUT} excluded Google Play app IDs are supported`,
    }),
  playCountry: z.string().trim().toLowerCase().regex(PLAY_COUNTRY_REGEX, {
    message: 'playCountry must be a 2-letter ISO code (e.g. us, kr, jp)',
  }),
  playLang: z.string().trim().regex(PLAY_LANG_REGEX, {
    message: 'playLang must be a valid language code (e.g. en, ko, ja, zh-CN)',
  }),
})

export type PlayStoreInput = z.infer<typeof PlayStoreInputSchema>

export function parsePlayStoreInput(raw: RawPlayStoreInput): PlayStoreInput {
  const playApps = dedupePreserveOrder(splitCommaOrWhitespaceList(raw.playApps))
  const playExcludeApps = dedupePreserveOrder(splitCommaOrWhitespaceList(raw.playExcludeApps))
  const playCountry = raw.playCountry?.trim().toLowerCase() || 'us'
  const playLang = raw.playLang?.trim() || 'en'

  return PlayStoreInputSchema.parse({
    playDeveloper: raw.playDeveloper,
    playApps,
    playExcludeApps,
    playCountry,
    playLang,
  })
}

const httpsUrlOptional = z
  .string()
  .url()
  .refine(value => /^https:\/\//i.test(value), { message: 'Image URL must use https://' })
  .optional()
  .catch(undefined)

const authorEntrySchema = z.object({
  name: z.string().trim().min(1),
})

export const PlaySoftwareJsonLdSchema = z.object({
  '@type': z.union([z.literal('SoftwareApplication'), z.array(z.string())]),
  name: z.string().trim().min(1),
  image: httpsUrlOptional,
  applicationCategory: z.string().trim().min(1).optional().catch(undefined),
  author: z
    .union([authorEntrySchema, z.array(authorEntrySchema), z.string().trim().min(1)])
    .optional()
    .catch(undefined),
  aggregateRating: z
    .object({
      ratingValue: z.coerce.number().min(0).max(5).optional().catch(undefined),
      ratingCount: z.coerce.number().int().nonnegative().optional().catch(undefined),
    })
    .optional()
    .catch(undefined),
})

export type PlaySoftwareJsonLd = z.infer<typeof PlaySoftwareJsonLdSchema>
