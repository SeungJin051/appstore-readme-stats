import * as z from 'zod'

export const GITHUB_HANDLE_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/

export const GITHUB_HIDE_OPTIONS = [
  'stars',
  'commits',
  'prs',
  'issues',
  'repos',
  'languages',
] as const

export type GitHubHideOption = (typeof GITHUB_HIDE_OPTIONS)[number]

export const OSS_SORT_OPTIONS = ['stars', 'prs'] as const
export type OssSortOption = (typeof OSS_SORT_OPTIONS)[number]

export interface RawGitHubInput {
  githubUsername?: string
  githubIncludePrivate?: string | boolean
  githubTitle?: string
  githubHide?: string | string[]
  ossContributions?: string | boolean
  ossTitle?: string
  ossInclude?: string | string[]
  ossExclude?: string | string[]
  ossSort?: string
}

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

export function normalizeGitHubHandle(raw?: string): string | undefined {
  if (!raw) return undefined
  const trimmed = raw.replace(/[\r\n]+/g, ' ').trim()
  if (!trimmed) return undefined
  const urlMatch = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)/i.exec(trimmed)
  const candidate = (urlMatch?.[1] ?? trimmed.replace(/^@/, '')).trim()
  return candidate || undefined
}

export const GitHubInputSchema = z.object({
  githubUsername: z
    .string()
    .optional()
    .transform(v => normalizeGitHubHandle(v))
    .refine(v => v === undefined || GITHUB_HANDLE_REGEX.test(v), {
      message: 'github_username must be a valid GitHub handle (1-39 alphanumeric or hyphen chars)',
    }),
  githubIncludePrivate: z.boolean(),
  githubTitle: z
    .string()
    .trim()
    .transform(v => v.replace(/[\r\n]+/g, ' ').trim())
    .refine(v => v.length <= 80, { message: 'github_title must be 80 characters or fewer' })
    .optional()
    .transform(v => (v === '' ? undefined : v)),
  githubHide: z.array(z.enum(GITHUB_HIDE_OPTIONS)),
  ossContributions: z.boolean(),
  ossTitle: z
    .string()
    .trim()
    .transform(v => v.replace(/[\r\n]+/g, ' ').trim())
    .refine(v => v.length <= 80, { message: 'oss_title must be 80 characters or fewer' })
    .optional()
    .transform(v => (v === '' ? undefined : v)),
  ossInclude: z.array(z.string().min(1).max(100)).max(20),
  ossExclude: z.array(z.string().min(1).max(100)).max(20),
  ossSort: z.enum(OSS_SORT_OPTIONS),
})

export type GitHubInput = z.infer<typeof GitHubInputSchema>

function coerceBoolean(value: string | boolean | undefined, field: string): boolean {
  if (typeof value === 'boolean') return value
  const normalized = (value ?? '').trim().toLowerCase()
  if (normalized === '' || normalized === 'false') return false
  if (normalized === 'true') return true
  throw new z.ZodError([
    {
      code: 'custom',
      path: [field],
      message: `Invalid boolean value "${value}" (expected "true" or "false")`,
    },
  ])
}

export function parseGitHubInput(raw: RawGitHubInput): GitHubInput {
  const githubHide = dedupePreserveOrder(splitCommaList(raw.githubHide).map(h => h.toLowerCase()))
  const ossInclude = dedupePreserveOrder(splitCommaList(raw.ossInclude).map(e => e.toLowerCase()))
  const ossExclude = dedupePreserveOrder(splitCommaList(raw.ossExclude).map(e => e.toLowerCase()))
  const rawOssSort = (raw.ossSort ?? 'stars').trim().toLowerCase() || 'stars'
  return GitHubInputSchema.parse({
    githubUsername: raw.githubUsername,
    githubIncludePrivate: coerceBoolean(raw.githubIncludePrivate, 'githubIncludePrivate'),
    githubTitle: raw.githubTitle,
    githubHide,
    ossContributions: coerceBoolean(raw.ossContributions, 'ossContributions'),
    ossTitle: raw.ossTitle,
    ossInclude,
    ossExclude,
    ossSort: rawOssSort,
  })
}
