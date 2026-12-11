import * as z from 'zod'

export const MAX_TECH_STACK_GROUPS = 3
export const MAX_TECH_STACK_ITEMS = 16

export interface TechStackGroup {
  label?: string
  items: string[]
}

export interface ProfileHeaderData {
  name: string
  role?: string
  bio?: string
  status?: string
  handle?: string
  avatarDataUri?: string
  avatarUrl?: string
}

export interface TechStackData {
  title?: string
  subtitle?: string
  groups: TechStackGroup[]
  totalItems: number
}

export interface RawProfileKitInput {
  profileName?: string
  profileRole?: string
  profileBio?: string
  profileStatus?: string
  profileAvatar?: string | boolean
  techStack?: string
  stackTitle?: string
  stackSubtitle?: string
}

function cleanSingleLine(value: string | undefined): string | undefined {
  if (!value) return undefined
  const cleaned = value.replace(/[\r\n]+/g, ' ').trim()
  return cleaned || undefined
}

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

/**
 * Parses `tech_stack` supporting both flat comma-separated lists and Apple Tech Specs grouped syntax:
 * - Flat: `"Swift, SwiftUI, TypeScript, React, Docker"`
 * - Grouped: `"Mobile: Swift, SwiftUI, Kotlin | Web: TypeScript, React | Cloud: Docker, AWS"`
 */
export function parseTechStackGroups(raw?: string): TechStackGroup[] {
  const cleaned = cleanSingleLine(raw)
  if (!cleaned) return []

  const rawSegments = cleaned
    .split(/[|;]+/)
    .map(segment => segment.trim())
    .filter(Boolean)

  const hasExplicitGroups = rawSegments.some(segment => /^[^,:]{1,24}:\s*.+/.test(segment))
  if (!hasExplicitGroups) {
    const items = dedupeItems(
      cleaned
        .split(',')
        .map(item => item.trim())
        .filter(Boolean)
    ).slice(0, MAX_TECH_STACK_ITEMS)
    return items.length > 0 ? [{ items }] : []
  }

  const groups: TechStackGroup[] = []
  let remaining = MAX_TECH_STACK_ITEMS

  for (const segment of rawSegments) {
    if (groups.length >= MAX_TECH_STACK_GROUPS || remaining <= 0) break
    const colonIdx = segment.indexOf(':')
    let label: string | undefined
    let body = segment
    if (colonIdx > 0 && colonIdx <= 24) {
      label = segment.slice(0, colonIdx).trim() || undefined
      body = segment.slice(colonIdx + 1)
    }
    const items = dedupeItems(
      body
        .split(',')
        .map(item => item.trim())
        .filter(Boolean)
    ).slice(0, remaining)

    if (items.length > 0) {
      groups.push({ label, items })
      remaining -= items.length
    }
  }

  return groups
}

function dedupeItems(items: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of items) {
    const key = item.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      result.push(item)
    }
  }
  return result
}

const optionalBoundedText = (maxLen: number, fieldName: string) =>
  z
    .string()
    .optional()
    .transform(v => cleanSingleLine(v))
    .refine(v => v === undefined || v.length <= maxLen, {
      message: `${fieldName} must be ${maxLen} characters or fewer`,
    })

export const ProfileKitInputSchema = z.object({
  profileName: optionalBoundedText(60, 'profile_name'),
  profileRole: optionalBoundedText(80, 'profile_role'),
  profileBio: optionalBoundedText(140, 'profile_bio'),
  profileStatus: optionalBoundedText(48, 'profile_status'),
  profileAvatar: z.boolean(),
  techStack: optionalBoundedText(400, 'tech_stack'),
  stackTitle: optionalBoundedText(60, 'stack_title'),
  stackSubtitle: optionalBoundedText(60, 'stack_subtitle'),
})

export type ProfileKitInput = z.infer<typeof ProfileKitInputSchema>

export function parseProfileKitInput(raw: RawProfileKitInput): ProfileKitInput {
  return ProfileKitInputSchema.parse({
    profileName: raw.profileName,
    profileRole: raw.profileRole,
    profileBio: raw.profileBio,
    profileStatus: raw.profileStatus,
    profileAvatar: coerceBoolean(raw.profileAvatar, 'profileAvatar'),
    techStack: raw.techStack,
    stackTitle: raw.stackTitle,
    stackSubtitle: raw.stackSubtitle,
  })
}

export function buildTechStackData(input: {
  techStack?: string
  stackTitle?: string
  stackSubtitle?: string
}): TechStackData | undefined {
  const groups = parseTechStackGroups(input.techStack)
  const totalItems = groups.reduce((acc, g) => acc + g.items.length, 0)
  if (totalItems === 0) return undefined
  return {
    title: input.stackTitle,
    subtitle: input.stackSubtitle,
    groups,
    totalItems,
  }
}

export function hasProfileHeaderInput(input: {
  profileName?: string
  profileRole?: string
  profileBio?: string
}): boolean {
  return Boolean(input.profileName || input.profileRole || input.profileBio)
}
