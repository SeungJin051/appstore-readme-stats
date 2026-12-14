import type { GitHubHideOption, OssSortOption } from '@/services/github/schema'
import type { HideOption } from '@/services/itunes/schema'
import { isLocalMediaPath, parseMediaItems } from '@/services/media/schema'
import {
  isNumericPlayDeveloperId,
  isValidPlayPackageId,
  PLAY_COUNTRY_REGEX,
  PLAY_LANG_REGEX,
} from '@/services/playstore/schema'
import { resolveStoreKind, type StoreKind } from '@/services/types'
import { parseAppPairs, type CardMode } from '@/services/unified/merger'
import {
  extractDisplayDomain,
  parseWebProjectItems,
  type WebProjectInputItem,
  type WebProjectLayout,
} from '@/services/web/schema'
import { isValidBranchName } from '@/shared/branch'
import { getThemeAppearance, type ThemeName } from '@/themes'

export const REPO_URL = 'https://github.com/SeungJin051/appstore-readme-stats'
export const ACTION_REF = 'SeungJin051/appstore-readme-stats@v1'

export type CardLinkTarget = 'repo' | 'appstore'

export interface AppLinkItem {
  store?: StoreKind
  trackId: number | string
  trackName: string
  country?: string
  countriesFound?: string[]
}

export interface AppLinkEntry {
  store: StoreKind
  trackId: string
  label: string
  country: string
  url: string
}

export interface SnippetOptions {
  githubUsername: string
  /** Set to false when generating a non-store developer kit (Header / GitHub Stats / Tech Stack only) */
  includeStoreCards?: boolean
  includeHeader?: boolean
  profileName?: string
  profileRole?: string
  profileBio?: string
  profileStatus?: string
  profileAvatar?: boolean
  includeGitHubStats?: boolean
  githubIncludePrivate?: boolean
  githubTitle?: string
  githubHide?: GitHubHideOption[]
  includeOssContributions?: boolean
  ossTitle?: string
  ossInclude?: string
  ossExclude?: string
  ossSort?: OssSortOption
  includeTechStack?: boolean
  techStack?: string
  stackTitle?: string
  stackSubtitle?: string
  includeMedia?: boolean
  mediaItems?: string
  mediaTitle?: string
  mediaLayout?: 'card' | 'wide'
  mediaInterval?: number
  includeWebProjects?: boolean
  webProjects?: string
  webLayout?: WebProjectLayout
  artistId?: string
  artistCountry?: string
  apps: string[]
  appCountries?: Record<string, string>
  excludeApps?: string[]
  countries: string[]
  playDeveloper?: string
  playApps?: string[]
  playExcludeApps?: string[]
  playCountry?: string
  playLang?: string
  showDownloads?: boolean
  cardMode?: CardMode
  pairApps?: string
  themes: ThemeName[]
  title?: string
  hide: HideOption[]
  targetBranch: string
  cardLinkTarget?: CardLinkTarget
  includeAppLinks?: boolean
  appLinks?: AppLinkItem[]
  /** Fallback sample IDs from the active preset when no custom URLs have been entered yet */
  sampleArtistId?: string
  sampleApps?: string[]
  samplePlayDeveloper?: string
  samplePlayApps?: string[]
  sampleCardMode?: CardMode
}

const MAX_SNIPPET_APP_LINKS = 6
const GITHUB_HANDLE_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/
const NUMERIC_ID_REGEX = /^[1-9]\d{0,14}$/

function stripControlChars(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001F\u007F]+/g, ' ').trim()
}

function escapeYamlSingleQuoted(value: string): string {
  return stripControlChars(value).replace(/'/g, "''")
}

function escapeHtmlText(value: string): string {
  return stripControlChars(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escapeMarkdownLabel(value: string): string {
  return stripControlChars(value).replace(/([\\[\]])/g, '\\$1')
}

function encodeUrlSegmentForMarkdown(segment: string): string {
  return encodeURIComponent(segment).replace(/\(/g, '%28').replace(/\)/g, '%29')
}

function normalizeOptionalCountry(country?: string): string | undefined {
  if (!country) return undefined
  const normalized = country.trim().toLowerCase()
  return PLAY_COUNTRY_REGEX.test(normalized) ? normalized : undefined
}

function sanitizeCountry(country?: string): string {
  return normalizeOptionalCountry(country) ?? 'us'
}

function sanitizePlayLang(lang?: string): string {
  const trimmed = lang?.trim()
  return trimmed && PLAY_LANG_REGEX.test(trimmed) ? trimmed : 'en'
}

export function normalizeGitHubUsername(username: string): string {
  const trimmed = stripControlChars(username)
  const urlMatch = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)/i.exec(trimmed)
  const candidate = urlMatch?.[1] ?? trimmed.replace(/^@/, '')
  return candidate.trim()
}

export function isValidGitHubUsername(username: string): boolean {
  return GITHUB_HANDLE_REGEX.test(normalizeGitHubUsername(username))
}

function sanitizeUsername(username: string): string {
  const normalized = normalizeGitHubUsername(username)
  return GITHUB_HANDLE_REGEX.test(normalized) ? normalized : 'YOUR_USERNAME'
}

function sanitizeBranch(branch: string): string {
  const cleaned = stripControlChars(branch)
  return isValidBranchName(cleaned) ? cleaned : 'appstore-stats'
}

function encodeBranchPath(branch: string): string {
  return sanitizeBranch(branch).split('/').map(encodeUrlSegmentForMarkdown).join('/')
}

function sanitizeNumericId(id: number | string): string | null {
  const cleaned = String(id).trim()
  return NUMERIC_ID_REGEX.test(cleaned) ? cleaned : null
}

function sanitizePlayPackageId(id: number | string): string | null {
  const cleaned = String(id).trim()
  return isValidPlayPackageId(cleaned) ? cleaned : null
}

function sanitizePlayDeveloper(developer?: string): string | null {
  if (!developer) return null
  const cleaned = stripControlChars(developer)
  if (!cleaned || cleaned.length > 100) return null
  return cleaned
}

function resolveAppStoreCountry(
  trackId: string,
  options: SnippetOptions,
  app?: Pick<AppLinkItem, 'country' | 'countriesFound'>
): string {
  const primaryCountry = sanitizeCountry(options.countries[0])
  const explicitOverride = normalizeOptionalCountry(app?.country)
  if (explicitOverride) {
    return explicitOverride
  }

  const parsedCountry = normalizeOptionalCountry(options.appCountries?.[trackId])
  if (parsedCountry) {
    return parsedCountry
  }

  const found = (app?.countriesFound ?? [])
    .map(c => normalizeOptionalCountry(c))
    .filter((c): c is string => Boolean(c))
  if (found.length > 0) {
    if (found.includes(primaryCountry)) {
      return primaryCountry
    }
    return found[0] ?? primaryCountry
  }

  return primaryCountry
}

export function buildAppStoreAppUrl(trackId: number | string, country = 'us'): string {
  const safeId = sanitizeNumericId(trackId)
  if (!safeId) return REPO_URL
  return `https://apps.apple.com/${sanitizeCountry(country)}/app/id${safeId}`
}

export function buildAppStoreDeveloperUrl(artistId: string, country = 'us'): string {
  const safeId = sanitizeNumericId(artistId)
  if (!safeId) return REPO_URL
  return `https://apps.apple.com/${sanitizeCountry(country)}/developer/id${safeId}`
}

export function buildPlayStoreAppUrl(packageId: string): string {
  const safePkg = sanitizePlayPackageId(packageId)
  if (!safePkg) return REPO_URL
  return `https://play.google.com/store/apps/details?id=${encodeURIComponent(safePkg)}`
}

export function buildPlayStoreDeveloperUrl(developer: string): string {
  const safeDev = sanitizePlayDeveloper(developer)
  if (!safeDev) return REPO_URL
  const segment = isNumericPlayDeveloperId(safeDev) ? 'dev' : 'developer'
  return `https://play.google.com/store/apps/${segment}?id=${encodeURIComponent(safeDev)}`
}

export function resolveActiveStores(options: SnippetOptions): {
  appStore: boolean
  playStore: boolean
} {
  const hasExplicitAppStore =
    Boolean(options.artistId && sanitizeNumericId(options.artistId)) ||
    options.apps.some(id => sanitizeNumericId(id) !== null)
  const hasExplicitPlayStore =
    Boolean(sanitizePlayDeveloper(options.playDeveloper)) ||
    (options.playApps ?? []).some(id => sanitizePlayPackageId(id) !== null)

  if (hasExplicitAppStore || hasExplicitPlayStore) {
    return {
      appStore: hasExplicitAppStore,
      playStore: hasExplicitPlayStore,
    }
  }

  const hasSampleApp =
    Boolean(options.sampleArtistId && sanitizeNumericId(options.sampleArtistId)) ||
    (options.sampleApps ?? []).some(id => sanitizeNumericId(id) !== null)
  const hasSamplePlay =
    Boolean(sanitizePlayDeveloper(options.samplePlayDeveloper)) ||
    (options.samplePlayApps ?? []).some(id => sanitizePlayPackageId(id) !== null)

  if (hasSampleApp && hasSamplePlay) {
    return { appStore: true, playStore: true }
  }
  if (hasSamplePlay) {
    return { appStore: false, playStore: true }
  }

  return { appStore: true, playStore: false }
}

export function resolveCardLinkUrl(options: SnippetOptions, store: StoreKind = 'appstore'): string {
  if (options.cardLinkTarget !== 'appstore') {
    return REPO_URL
  }

  if (store === 'playstore') {
    const safeDev = sanitizePlayDeveloper(options.playDeveloper)
    if (safeDev) {
      return buildPlayStoreDeveloperUrl(safeDev)
    }
    const firstPkg = (options.playApps ?? []).find(id => sanitizePlayPackageId(id) !== null)
    if (firstPkg) {
      return buildPlayStoreAppUrl(firstPkg)
    }
    const sampleDev = sanitizePlayDeveloper(options.samplePlayDeveloper)
    if (sampleDev) {
      return buildPlayStoreDeveloperUrl(sampleDev)
    }
    const firstSamplePkg = (options.samplePlayApps ?? []).find(
      id => sanitizePlayPackageId(id) !== null
    )
    if (firstSamplePkg) {
      return buildPlayStoreAppUrl(firstSamplePkg)
    }
    return REPO_URL
  }

  const primaryCountry = sanitizeCountry(options.countries[0])
  if (options.artistId) {
    return buildAppStoreDeveloperUrl(
      options.artistId,
      normalizeOptionalCountry(options.artistCountry) ?? primaryCountry
    )
  }
  if (options.apps.length > 0 && options.apps[0]) {
    const safeId = sanitizeNumericId(options.apps[0])
    if (safeId) {
      const matchedApp = options.appLinks?.find(
        item => resolveStoreKind(item.store) === 'appstore' && String(item.trackId) === safeId
      )
      return buildAppStoreAppUrl(safeId, resolveAppStoreCountry(safeId, options, matchedApp))
    }
  }
  if (options.sampleArtistId) {
    return buildAppStoreDeveloperUrl(options.sampleArtistId, primaryCountry)
  }
  const firstAppStoreLink = options.appLinks?.find(
    item => resolveStoreKind(item.store) === 'appstore'
  )
  if (firstAppStoreLink) {
    const safeId = sanitizeNumericId(firstAppStoreLink.trackId)
    if (safeId) {
      return buildAppStoreAppUrl(safeId, resolveAppStoreCountry(safeId, options, firstAppStoreLink))
    }
  }
  return REPO_URL
}

function formatFallbackPackageLabel(pkg: string): string {
  const parts = pkg.split('.').filter(Boolean)
  const tail = parts[parts.length - 1]
  if (!tail || tail === 'android' || tail === 'app') {
    const prev = parts[parts.length - 2]
    if (prev) return prev.charAt(0).toUpperCase() + prev.slice(1)
  }
  return tail ? tail.charAt(0).toUpperCase() + tail.slice(1) : pkg
}

export function resolveAppLinkEntries(options: SnippetOptions): AppLinkEntry[] {
  const entries: AppLinkEntry[] = []
  const seenUrls = new Set<string>()
  const pushEntry = (entry: AppLinkEntry) => {
    if (!seenUrls.has(entry.url) && entries.length < MAX_SNIPPET_APP_LINKS) {
      seenUrls.add(entry.url)
      entries.push(entry)
    }
  }

  if (options.appLinks && options.appLinks.length > 0) {
    for (const app of options.appLinks) {
      const store = resolveStoreKind(app.store)
      if (store === 'playstore') {
        const safePkg = sanitizePlayPackageId(app.trackId)
        if (!safePkg) continue
        pushEntry({
          store: 'playstore',
          trackId: safePkg,
          label: stripControlChars(app.trackName) || formatFallbackPackageLabel(safePkg),
          country: sanitizeCountry(options.playCountry),
          url: buildPlayStoreAppUrl(safePkg),
        })
      } else {
        const safeId = sanitizeNumericId(app.trackId)
        if (!safeId) continue
        const country = resolveAppStoreCountry(safeId, options, app)
        pushEntry({
          store: 'appstore',
          trackId: safeId,
          label: stripControlChars(app.trackName) || `App #${safeId}`,
          country,
          url: buildAppStoreAppUrl(safeId, country),
        })
      }
    }
  } else {
    for (const id of options.apps) {
      const safeId = sanitizeNumericId(id)
      if (!safeId) continue
      const country = resolveAppStoreCountry(safeId, options)
      pushEntry({
        store: 'appstore',
        trackId: safeId,
        label: `App #${safeId}`,
        country,
        url: buildAppStoreAppUrl(safeId, country),
      })
    }
  }

  // Also include explicitly entered Play Store packages if not already covered by appLinks
  for (const pkg of options.playApps ?? []) {
    const safePkg = sanitizePlayPackageId(pkg)
    if (!safePkg) continue
    pushEntry({
      store: 'playstore',
      trackId: safePkg,
      label: formatFallbackPackageLabel(safePkg),
      country: sanitizeCountry(options.playCountry),
      url: buildPlayStoreAppUrl(safePkg),
    })
  }

  return entries
}

function buildAppLinkChipsLines(options: SnippetOptions, indent = '  '): string[] {
  const entries = resolveAppLinkEntries(options)
  if (entries.length === 0) return []
  return entries.map(
    entry =>
      `${indent}<a href="${escapeHtmlText(entry.url)}"><kbd>&ensp;${escapeHtmlText(entry.label)} ↗&ensp;</kbd></a>`
  )
}

export interface GitHubQuickLinks {
  isReady: boolean
  username: string
  profileRepoUrl: string
  createWorkflowUrl: string
  actionsTabUrl: string
  editReadmeUrl: string
  permissionsUrl: string
  uploadAssetsUrl: string
}

const MAX_PREFILL_URL_ENCODED_LEN = 4000

export function buildGitHubQuickLinks(
  githubUsername: string,
  workflowYaml?: string
): GitHubQuickLinks {
  const username = normalizeGitHubUsername(githubUsername)
  const isReady = GITHUB_HANDLE_REGEX.test(username)
  const user = isReady ? username : 'YOUR_USERNAME'
  const repoBase = `https://github.com/${encodeURIComponent(user)}/${encodeURIComponent(user)}`
  const baseCreateUrl = `${repoBase}/new/main?filename=.github/workflows/appstore-stats.yml`
  const encodedYaml = workflowYaml ? encodeURIComponent(workflowYaml) : ''
  const createWorkflowUrl =
    encodedYaml && encodedYaml.length <= MAX_PREFILL_URL_ENCODED_LEN
      ? `${baseCreateUrl}&value=${encodedYaml}`
      : baseCreateUrl

  return {
    isReady,
    username: user,
    profileRepoUrl: repoBase,
    createWorkflowUrl,
    actionsTabUrl: `${repoBase}/actions`,
    editReadmeUrl: `${repoBase}/edit/main/README.md`,
    permissionsUrl: `${repoBase}/settings/actions`,
    uploadAssetsUrl: `${repoBase}/upload/main`,
  }
}

function resolveEffectiveCardMode(
  options: SnippetOptions,
  active: { appStore: boolean; playStore: boolean }
): CardMode {
  if (!(active.appStore && active.playStore)) {
    return 'separate'
  }
  return options.cardMode ?? options.sampleCardMode ?? 'separate'
}

function sanitizePairAppsForYaml(raw?: string): string {
  if (!raw?.trim()) return ''
  try {
    return parseAppPairs(raw)
      .map(pair => `${pair.appStoreId}=${pair.playAppId}`)
      .join(',')
  } catch {
    return ''
  }
}

interface ResolvedKitModules {
  includeStore: boolean
  header: boolean
  github: boolean
  oss: boolean
  stack: boolean
  media: boolean
  webItems: WebProjectInputItem[]
  hasAnyKitModule: boolean
}

function safeParseWebProjectsForSnippet(raw?: string): WebProjectInputItem[] {
  if (!raw?.trim()) return []
  try {
    return parseWebProjectItems(raw)
  } catch {
    return []
  }
}

function resolveKitModules(options: SnippetOptions): ResolvedKitModules {
  const includeStore = options.includeStoreCards !== false
  const header = Boolean(options.includeHeader)
  const github = Boolean(options.includeGitHubStats)
  const oss = Boolean(options.includeOssContributions)
  const stack = Boolean(options.includeTechStack && stripControlChars(options.techStack ?? ''))
  const media = Boolean(options.includeMedia && (options.mediaItems ?? '').trim())
  const webItems = options.includeWebProjects
    ? safeParseWebProjectsForSnippet(options.webProjects)
    : []
  return {
    includeStore,
    header,
    github,
    oss,
    stack,
    media,
    webItems,
    hasAnyKitModule:
      header || github || oss || stack || media || webItems.length > 0 || !includeStore,
  }
}

export function generateWorkflowYaml(options: SnippetOptions): string {
  const kit = resolveKitModules(options)
  const active = kit.includeStore
    ? resolveActiveStores(options)
    : { appStore: false, playStore: false }
  const effectiveCardMode = resolveEffectiveCardMode(options, active)

  let parsedMediaSlides: ReturnType<typeof parseMediaItems> = []
  if (kit.media) {
    try {
      parsedMediaSlides = parseMediaItems(options.mediaItems)
    } catch {
      parsedMediaSlides = []
    }
  }
  const hasLocalMediaPaths = parsedMediaSlides.some(slide => isLocalMediaPath(slide.src))

  const lines: string[] = [
    kit.hasAnyKitModule ? 'name: Update Profile README Stats' : 'name: Update App Store Stats',
    '',
    'on:',
    '  push:',
    '    paths:',
    "      - '.github/workflows/*.yml'",
    "      - '.github/workflows/*.yaml'",
    ...(hasLocalMediaPaths ? ["      - 'assets/**'"] : []),
    '  schedule:',
    "    - cron: '17 0 * * *'",
    '  workflow_dispatch:',
    '',
    'permissions:',
    '  contents: write',
    '',
    'jobs:',
    '  update-card:',
    '    runs-on: ubuntu-latest',
    '    steps:',
    ...(hasLocalMediaPaths ? ['      - uses: actions/checkout@v4'] : []),
    `      - uses: ${ACTION_REF}`,
    '        with:',
  ]

  const safeUsername = sanitizeUsername(options.githubUsername)

  if (kit.header) {
    const safeProfileName = stripControlChars(options.profileName ?? '') || safeUsername
    const safeProfileRole = stripControlChars(options.profileRole ?? '')
    const safeProfileBio = stripControlChars(options.profileBio ?? '')
    const safeProfileStatus = stripControlChars(options.profileStatus ?? '')
    lines.push(`          profile_name: '${escapeYamlSingleQuoted(safeProfileName)}'`)
    if (safeProfileRole) {
      lines.push(`          profile_role: '${escapeYamlSingleQuoted(safeProfileRole)}'`)
    }
    if (safeProfileBio) {
      lines.push(`          profile_bio: '${escapeYamlSingleQuoted(safeProfileBio)}'`)
    }
    if (safeProfileStatus) {
      lines.push(`          profile_status: '${escapeYamlSingleQuoted(safeProfileStatus)}'`)
    }
    if (options.profileAvatar) {
      lines.push("          profile_avatar: 'true'")
    }
  }

  if (kit.github || kit.oss) {
    lines.push(`          github_username: '${escapeYamlSingleQuoted(safeUsername)}'`)
  }

  if (kit.github) {
    if (options.githubIncludePrivate) {
      lines.push("          github_include_private: 'true'")
    }
    const safeGhTitle = stripControlChars(options.githubTitle ?? '')
    if (safeGhTitle) {
      lines.push(`          github_title: '${escapeYamlSingleQuoted(safeGhTitle)}'`)
    }
    if (options.githubHide && options.githubHide.length > 0) {
      lines.push(`          github_hide: '${escapeYamlSingleQuoted(options.githubHide.join(','))}'`)
    }
  }

  if (kit.oss) {
    lines.push("          oss_contributions: 'true'")
    const safeOssTitle = stripControlChars(options.ossTitle ?? '')
    if (safeOssTitle) {
      lines.push(`          oss_title: '${escapeYamlSingleQuoted(safeOssTitle)}'`)
    }
    const safeOssInclude = stripControlChars(options.ossInclude ?? '')
    if (safeOssInclude) {
      lines.push(`          oss_include: '${escapeYamlSingleQuoted(safeOssInclude)}'`)
    }
    const safeOssExclude = stripControlChars(options.ossExclude ?? '')
    if (safeOssExclude) {
      lines.push(`          oss_exclude: '${escapeYamlSingleQuoted(safeOssExclude)}'`)
    }
    if (options.ossSort && options.ossSort !== 'stars') {
      lines.push(`          oss_sort: '${escapeYamlSingleQuoted(options.ossSort)}'`)
    }
  }

  if (kit.stack) {
    const safeStack = stripControlChars(options.techStack ?? '')
    if (safeStack) {
      lines.push(`          tech_stack: '${escapeYamlSingleQuoted(safeStack)}'`)
    }
    const safeStackTitle = stripControlChars(options.stackTitle ?? '')
    if (safeStackTitle) {
      lines.push(`          stack_title: '${escapeYamlSingleQuoted(safeStackTitle)}'`)
    }
    const safeStackSubtitle = stripControlChars(options.stackSubtitle ?? '')
    if (safeStackSubtitle) {
      lines.push(`          stack_subtitle: '${escapeYamlSingleQuoted(safeStackSubtitle)}'`)
    }
  }

  if (kit.media) {
    const mediaLines = (options.mediaItems ?? '')
      .split(/\r?\n/)
      .map(l => stripControlChars(l))
      .filter(Boolean)
    if (mediaLines.length === 1) {
      lines.push(`          media_items: '${escapeYamlSingleQuoted(mediaLines[0]!)}'`)
    } else if (mediaLines.length > 1) {
      lines.push('          media_items: |')
      for (const ml of mediaLines.slice(0, 4)) {
        lines.push(`            ${ml}`)
      }
    }
    const safeMediaTitle = stripControlChars(options.mediaTitle ?? '')
    if (safeMediaTitle) {
      lines.push(`          media_title: '${escapeYamlSingleQuoted(safeMediaTitle)}'`)
    }
    if (options.mediaLayout === 'wide') {
      lines.push("          media_layout: 'wide'")
    }
    if (options.mediaInterval && options.mediaInterval !== 4) {
      lines.push(`          media_interval: '${options.mediaInterval}'`)
    }
  }

  if (kit.webItems.length > 0) {
    const webLines = (options.webProjects ?? '')
      .split(/\r?\n/)
      .map(l => stripControlChars(l))
      .filter(Boolean)
    if (webLines.length === 1) {
      lines.push(`          web_projects: '${escapeYamlSingleQuoted(webLines[0]!)}'`)
    } else if (webLines.length > 1) {
      lines.push('          web_projects: |')
      for (const wl of webLines.slice(0, 4)) {
        lines.push(`            ${wl}`)
      }
    }
    if (options.webLayout === 'wide') {
      lines.push("          web_layout: 'wide'")
    }
  }

  const safeArtistId = options.artistId ? sanitizeNumericId(options.artistId) : null
  const safeApps = options.apps
    .map(id => sanitizeNumericId(id))
    .filter((id): id is string => id !== null)
  const safeExcludeApps = (options.excludeApps ?? [])
    .map(id => sanitizeNumericId(id))
    .filter((id): id is string => id !== null)

  const safePlayDev = sanitizePlayDeveloper(options.playDeveloper)
  const safePlayApps = (options.playApps ?? [])
    .map(id => sanitizePlayPackageId(id))
    .filter((id): id is string => id !== null)
  const safePlayExcludeApps = (options.playExcludeApps ?? [])
    .map(id => sanitizePlayPackageId(id))
    .filter((id): id is string => id !== null)

  if (active.appStore) {
    if (safeArtistId) {
      lines.push(`          artist_id: '${escapeYamlSingleQuoted(safeArtistId)}'`)
    }
    if (safeApps.length > 0) {
      lines.push(`          apps: '${escapeYamlSingleQuoted(safeApps.join(','))}'`)
    } else if (!safeArtistId) {
      if (options.sampleArtistId && sanitizeNumericId(options.sampleArtistId)) {
        lines.push(
          `          artist_id: '${escapeYamlSingleQuoted(options.sampleArtistId)}' # Replace with your App Store developer ID (or use apps)`
        )
      } else if (options.sampleApps && options.sampleApps.length > 0) {
        lines.push(
          `          apps: '${escapeYamlSingleQuoted(options.sampleApps.join(','))}' # Replace with your App Store app ID(s)`
        )
      } else {
        lines.push(
          "          artist_id: '281956209' # Replace with your App Store developer ID (or use apps)"
        )
      }
    }
    if (safeExcludeApps.length > 0) {
      lines.push(`          exclude_apps: '${escapeYamlSingleQuoted(safeExcludeApps.join(','))}'`)
    }
    const countries =
      options.countries.length > 0 ? options.countries.map(c => sanitizeCountry(c)) : ['us']
    lines.push(`          countries: '${escapeYamlSingleQuoted(countries.join(','))}'`)
  }

  if (active.playStore) {
    if (safePlayDev) {
      lines.push(`          play_developer: '${escapeYamlSingleQuoted(safePlayDev)}'`)
    }
    if (safePlayApps.length > 0) {
      lines.push(`          play_apps: '${escapeYamlSingleQuoted(safePlayApps.join(','))}'`)
    } else if (!safePlayDev) {
      const samplePlayDev = sanitizePlayDeveloper(options.samplePlayDeveloper)
      const samplePlayApps = (options.samplePlayApps ?? [])
        .map(id => sanitizePlayPackageId(id))
        .filter((id): id is string => id !== null)
      if (samplePlayDev) {
        lines.push(
          `          play_developer: '${escapeYamlSingleQuoted(samplePlayDev)}' # Replace with your Google Play developer ID/name (or use play_apps)`
        )
      } else if (samplePlayApps.length > 0) {
        lines.push(
          `          play_apps: '${escapeYamlSingleQuoted(samplePlayApps.join(','))}' # Replace with your Google Play package ID(s)`
        )
      }
    }
    if (safePlayExcludeApps.length > 0) {
      lines.push(
        `          play_exclude_apps: '${escapeYamlSingleQuoted(safePlayExcludeApps.join(','))}'`
      )
    }
    lines.push(
      `          play_country: '${escapeYamlSingleQuoted(sanitizeCountry(options.playCountry))}'`
    )
    const playLang = sanitizePlayLang(options.playLang)
    if (playLang !== 'en') {
      lines.push(`          play_lang: '${escapeYamlSingleQuoted(playLang)}'`)
    }
    if (options.showDownloads && effectiveCardMode !== 'unified') {
      lines.push("          show_downloads: 'true'")
    }
  }

  if (active.appStore && active.playStore && effectiveCardMode !== 'separate') {
    lines.push(`          card_mode: '${effectiveCardMode}'`)
    const safePairs = sanitizePairAppsForYaml(options.pairApps)
    if (safePairs) {
      lines.push(`          pair_apps: '${escapeYamlSingleQuoted(safePairs)}'`)
    }
  }

  const themes = options.themes.length > 0 ? options.themes : (['auto'] as ThemeName[])
  lines.push(`          themes: '${escapeYamlSingleQuoted(themes.join(','))}'`)

  if (active.appStore || active.playStore) {
    const safeTitle = options.title ? stripControlChars(options.title) : ''
    if (safeTitle) {
      lines.push(`          title: '${escapeYamlSingleQuoted(safeTitle)}'`)
    }
    if (options.hide.length > 0) {
      lines.push(`          hide: '${escapeYamlSingleQuoted(options.hide.join(','))}'`)
    }
  }

  lines.push(
    `          target_branch: '${escapeYamlSingleQuoted(sanitizeBranch(options.targetBranch))}'`
  )

  return lines.join('\n')
}

function getStorePrefix(store: StoreKind): string {
  if (store === 'unified') return 'mobile'
  return store === 'playstore' ? 'playstore' : 'appstore'
}

function getDefaultAltText(options: SnippetOptions, store: StoreKind): string {
  if (options.title?.trim()) return options.title.trim()
  if (store === 'unified') return 'App Store & Google Play Developer Summary'
  return store === 'playstore' ? 'Google Play Developer Summary' : 'App Store Developer Summary'
}

interface BentoCardDescriptor {
  prefix: string
  altText: string
  linkUrl: string
  width?: number
}

/**
 * Packs Bento cards into clean 2-column rows grouped by card height:
 * - 195px compact cards (`github`, `oss`, `stack`, store cards) never share a row with
 *   346px vertical Web OG cards or 310px vertical Media cards (eliminating awkward empty gaps).
 * - Paired `[App Store, Google Play]` cards always stay side-by-side on the same row.
 * - Within the 195px group, full 2-column rows appear before any single leftover card so
 *   centered single cards sit symmetrically at the bottom of the compact block.
 */
export function packBentoRows<T>(groups: {
  devCompact: T[]
  storePair?: [T, T]
  storeSingles?: T[]
  webCards?: T[]
  mediaCards?: T[]
}): T[][] {
  const rows: T[][] = []

  const compactFullRows: T[][] = []
  const compactLeftovers: T[] = []

  const chunkInto = (items: T[], targetFull: T[][], targetRemainder: T[]) => {
    for (let i = 0; i < items.length; i += 2) {
      if (i + 1 < items.length) {
        targetFull.push([items[i]!, items[i + 1]!])
      } else {
        targetRemainder.push(items[i]!)
      }
    }
  }

  const singles = groups.storeSingles ?? []
  if (groups.storePair) {
    chunkInto([...groups.devCompact, ...singles], compactFullRows, compactLeftovers)
    compactFullRows.push([groups.storePair[0], groups.storePair[1]])
  } else {
    chunkInto([...groups.devCompact, ...singles], compactFullRows, compactLeftovers)
  }

  rows.push(...compactFullRows)
  for (const leftover of compactLeftovers) {
    rows.push([leftover])
  }

  if (groups.webCards && groups.webCards.length > 0) {
    for (let i = 0; i < groups.webCards.length; i += 2) {
      rows.push(groups.webCards.slice(i, i + 2))
    }
  }

  if (groups.mediaCards && groups.mediaCards.length > 0) {
    for (let i = 0; i < groups.mediaCards.length; i += 2) {
      rows.push(groups.mediaCards.slice(i, i + 2))
    }
  }

  return rows
}

function buildKitCardDescriptors(
  options: SnippetOptions,
  kit: ResolvedKitModules,
  active: { appStore: boolean; playStore: boolean },
  effectiveCardMode: CardMode
): {
  header?: BentoCardDescriptor
  gridRows: BentoCardDescriptor[][]
  wideCards: BentoCardDescriptor[]
} {
  const user = sanitizeUsername(options.githubUsername)
  const profileUrl =
    user !== 'YOUR_USERNAME' ? `https://github.com/${encodeURIComponent(user)}` : REPO_URL

  const header: BentoCardDescriptor | undefined = kit.header
    ? {
        prefix: 'header',
        altText: stripControlChars(options.profileName ?? '') || `${user} Profile Header`,
        linkUrl: profileUrl,
        width: 868,
      }
    : undefined

  const devCompact: BentoCardDescriptor[] = []
  const webCards: BentoCardDescriptor[] = []
  const mediaCards: BentoCardDescriptor[] = []
  const wideCards: BentoCardDescriptor[] = []

  if (kit.github) {
    devCompact.push({
      prefix: 'github',
      altText: stripControlChars(options.githubTitle ?? '') || 'GitHub Stats',
      linkUrl: profileUrl,
    })
  }
  if (kit.oss) {
    devCompact.push({
      prefix: 'oss',
      altText: stripControlChars(options.ossTitle ?? '') || 'Open Source Contributions',
      linkUrl: profileUrl,
    })
  }
  if (kit.stack) {
    devCompact.push({
      prefix: 'stack',
      altText: stripControlChars(options.stackTitle ?? '') || 'Tech Stack',
      linkUrl: REPO_URL,
    })
  }
  if (kit.media) {
    const isWide = options.mediaLayout === 'wide'
    const mediaCard: BentoCardDescriptor = {
      prefix: 'media',
      altText: stripControlChars(options.mediaTitle ?? '') || 'Photo Showcase',
      linkUrl: profileUrl,
      width: isWide ? 868 : undefined,
    }
    if (isWide) {
      wideCards.push(mediaCard)
    } else {
      mediaCards.push(mediaCard)
    }
  }
  if (kit.webItems.length > 0) {
    const isWideWeb = options.webLayout === 'wide'
    kit.webItems.forEach((item, idx) => {
      const card: BentoCardDescriptor = {
        prefix: `web-${idx + 1}`,
        altText: item.title || extractDisplayDomain(item.url),
        linkUrl: item.url,
        width: isWideWeb ? 868 : undefined,
      }
      if (isWideWeb) {
        wideCards.push(card)
      } else {
        webCards.push(card)
      }
    })
  }

  let storePair: [BentoCardDescriptor, BentoCardDescriptor] | undefined
  const storeSingles: BentoCardDescriptor[] = []

  if (active.appStore && active.playStore) {
    if (effectiveCardMode === 'unified') {
      storeSingles.push({
        prefix: 'mobile',
        altText: getDefaultAltText(options, 'unified'),
        linkUrl: resolveCardLinkUrl(options, 'appstore'),
      })
    } else {
      if (effectiveCardMode === 'both') {
        storeSingles.push({
          prefix: 'mobile',
          altText: getDefaultAltText(options, 'unified'),
          linkUrl: resolveCardLinkUrl(options, 'appstore'),
        })
      }
      storePair = [
        {
          prefix: 'appstore',
          altText: getDefaultAltText(options, 'appstore'),
          linkUrl: resolveCardLinkUrl(options, 'appstore'),
        },
        {
          prefix: 'playstore',
          altText: getDefaultAltText(options, 'playstore'),
          linkUrl: resolveCardLinkUrl(options, 'playstore'),
        },
      ]
    }
  } else if (active.appStore) {
    storeSingles.push({
      prefix: 'appstore',
      altText: getDefaultAltText(options, 'appstore'),
      linkUrl: resolveCardLinkUrl(options, 'appstore'),
    })
  } else if (active.playStore) {
    storeSingles.push({
      prefix: 'playstore',
      altText: getDefaultAltText(options, 'playstore'),
      linkUrl: resolveCardLinkUrl(options, 'playstore'),
    })
  }

  const gridRows = packBentoRows({
    devCompact,
    storePair,
    storeSingles,
    webCards,
    mediaCards,
  })

  return { header, gridRows, wideCards }
}

function buildDescriptorPictureLines(
  baseUrl: string,
  card: BentoCardDescriptor,
  lightTheme: ThemeName,
  darkTheme: ThemeName,
  imgWidth?: number
): string[] {
  const widthAttr = imgWidth ? ` width="${imgWidth}"` : ''
  return [
    `<a href="${escapeHtmlText(card.linkUrl)}">`,
    '  <picture>',
    `    <source media="(prefers-color-scheme: dark)" srcset="${escapeHtmlText(`${baseUrl}/${card.prefix}-${darkTheme}.svg`)}" />`,
    `    <source media="(prefers-color-scheme: light)" srcset="${escapeHtmlText(`${baseUrl}/${card.prefix}-${lightTheme}.svg`)}" />`,
    `    <img${widthAttr} alt="${escapeHtmlText(card.altText)}" src="${escapeHtmlText(`${baseUrl}/${card.prefix}-${lightTheme}.svg`)}" />`,
    '  </picture>',
    '</a>',
  ]
}

function buildDescriptorImgLine(
  baseUrl: string,
  card: BentoCardDescriptor,
  selectedTheme: ThemeName,
  imgWidth?: number
): string {
  const widthAttr = imgWidth ? ` width="${imgWidth}"` : ''
  const src = `${baseUrl}/${card.prefix}-${selectedTheme}.svg`
  return `<a href="${escapeHtmlText(card.linkUrl)}"><img${widthAttr} alt="${escapeHtmlText(card.altText)}" src="${escapeHtmlText(src)}" /></a>`
}

function buildSinglePictureLines(
  baseUrl: string,
  store: StoreKind,
  lightTheme: ThemeName,
  darkTheme: ThemeName,
  options: SnippetOptions,
  imgWidth?: number
): string[] {
  const prefix = getStorePrefix(store)
  const altText = getDefaultAltText(options, store)
  const linkUrl = resolveCardLinkUrl(options, store)
  const widthAttr = imgWidth ? ` width="${imgWidth}"` : ''

  return [
    `<a href="${escapeHtmlText(linkUrl)}">`,
    '  <picture>',
    `    <source media="(prefers-color-scheme: dark)" srcset="${escapeHtmlText(`${baseUrl}/${prefix}-${darkTheme}.svg`)}" />`,
    `    <source media="(prefers-color-scheme: light)" srcset="${escapeHtmlText(`${baseUrl}/${prefix}-${lightTheme}.svg`)}" />`,
    `    <img${widthAttr} alt="${escapeHtmlText(altText)}" src="${escapeHtmlText(`${baseUrl}/${prefix}-${lightTheme}.svg`)}" />`,
    '  </picture>',
    '</a>',
  ]
}

export function generateReadmePictureSnippet(options: SnippetOptions): string {
  const kit = resolveKitModules(options)
  const active = kit.includeStore
    ? resolveActiveStores(options)
    : { appStore: false, playStore: false }
  const effectiveCardMode = resolveEffectiveCardMode(options, active)
  const user = encodeUrlSegmentForMarkdown(sanitizeUsername(options.githubUsername))
  const branchPath = encodeBranchPath(options.targetBranch)
  const baseUrl = `https://raw.githubusercontent.com/${user}/${user}/${branchPath}`

  // Always pair static light & dark SVGs inside <picture> (never adaptive `auto`/`transparent`)
  const darkTheme: ThemeName =
    options.themes.find(
      t => t !== 'auto' && t !== 'transparent' && getThemeAppearance(t) === 'dark'
    ) ?? 'github-dark'
  const lightTheme: ThemeName =
    options.themes.find(
      t => t !== 'auto' && t !== 'transparent' && getThemeAppearance(t) === 'light'
    ) ?? 'apple-light'

  if (kit.hasAnyKitModule) {
    const { header, gridRows, wideCards } = buildKitCardDescriptors(
      options,
      kit,
      active,
      effectiveCardMode
    )
    const totalGridCards = gridRows.reduce((sum, row) => sum + row.length, 0)
    const chipLines =
      options.includeAppLinks && kit.includeStore ? buildAppLinkChipsLines(options, '  ') : []
    const lines: string[] = ['<p align="left">']
    if (header) {
      lines.push(
        ...buildDescriptorPictureLines(baseUrl, header, lightTheme, darkTheme, 868).map(
          line => `  ${line}`
        )
      )
      if (gridRows.length > 0 || wideCards.length > 0) {
        lines.push('  <br />')
      }
    }
    const cardWidth = totalGridCards > 1 || header || wideCards.length > 0 ? 430 : undefined
    gridRows.forEach((row, rowIdx) => {
      if (rowIdx > 0) {
        lines.push('  <br />')
      }
      for (const card of row) {
        lines.push(
          ...buildDescriptorPictureLines(baseUrl, card, lightTheme, darkTheme, cardWidth).map(
            line => `  ${line}`
          )
        )
      }
    })
    wideCards.forEach((card, idx) => {
      if (gridRows.length > 0 || idx > 0) {
        lines.push('  <br />')
      }
      lines.push(
        ...buildDescriptorPictureLines(baseUrl, card, lightTheme, darkTheme, 868).map(
          line => `  ${line}`
        )
      )
    })
    if (chipLines.length > 0) {
      lines.push('  <br />', ...chipLines)
    }
    lines.push('</p>')
    return lines.join('\n')
  }

  if (active.appStore && active.playStore && effectiveCardMode === 'separate') {
    const appPicture = buildSinglePictureLines(
      baseUrl,
      'appstore',
      lightTheme,
      darkTheme,
      options,
      430
    )
    const playPicture = buildSinglePictureLines(
      baseUrl,
      'playstore',
      lightTheme,
      darkTheme,
      options,
      430
    )
    const chipLines = options.includeAppLinks ? buildAppLinkChipsLines(options, '  ') : []
    return [
      '<p align="center">',
      ...appPicture.map(line => `  ${line}`),
      ...playPicture.map(line => `  ${line}`),
      ...(chipLines.length > 0 ? ['  <br />', ...chipLines] : []),
      '</p>',
    ].join('\n')
  }

  const singleStore: StoreKind =
    active.appStore && active.playStore ? 'unified' : active.playStore ? 'playstore' : 'appstore'
  const pictureLines = buildSinglePictureLines(baseUrl, singleStore, lightTheme, darkTheme, options)

  if (options.includeAppLinks) {
    const chipLines = buildAppLinkChipsLines(options, '  ')
    if (chipLines.length > 0) {
      return [
        '<p>',
        ...pictureLines.map(line => `  ${line}`),
        '  <br />',
        ...chipLines,
        '</p>',
      ].join('\n')
    }
  }
  return pictureLines.join('\n')
}

export function generateReadmeMarkdownSnippet(
  options: SnippetOptions,
  selectedTheme: ThemeName
): string {
  const kit = resolveKitModules(options)
  const active = kit.includeStore
    ? resolveActiveStores(options)
    : { appStore: false, playStore: false }
  const effectiveCardMode = resolveEffectiveCardMode(options, active)
  const user = encodeUrlSegmentForMarkdown(sanitizeUsername(options.githubUsername))
  const branchPath = encodeBranchPath(options.targetBranch)
  const baseUrl = `https://raw.githubusercontent.com/${user}/${user}/${branchPath}`

  if (kit.hasAnyKitModule) {
    const { header, gridRows, wideCards } = buildKitCardDescriptors(
      options,
      kit,
      active,
      effectiveCardMode
    )
    const chipLines =
      options.includeAppLinks && kit.includeStore ? buildAppLinkChipsLines(options, '  ') : []
    if (
      !header &&
      wideCards.length === 0 &&
      gridRows.length === 1 &&
      gridRows[0]!.length === 1 &&
      chipLines.length === 0
    ) {
      const only = gridRows[0]![0]!
      const url = `${baseUrl}/${only.prefix}-${selectedTheme}.svg`
      return `[![${escapeMarkdownLabel(only.altText)}](${url})](${only.linkUrl})`
    }
    return generateSideBySideSnippet(options, selectedTheme)
  }

  if (active.appStore && active.playStore && effectiveCardMode === 'separate') {
    return generateSideBySideSnippet(options, selectedTheme)
  }

  const singleStore: StoreKind =
    active.appStore && active.playStore ? 'unified' : active.playStore ? 'playstore' : 'appstore'
  const prefix = getStorePrefix(singleStore)
  const cardUrl = `${baseUrl}/${prefix}-${selectedTheme}.svg`
  const altText = getDefaultAltText(options, singleStore)
  const linkUrl = resolveCardLinkUrl(options, singleStore)

  if (options.includeAppLinks) {
    const chipLines = buildAppLinkChipsLines(options, '  ')
    if (chipLines.length > 0) {
      return [
        '<p>',
        `  <a href="${escapeHtmlText(linkUrl)}"><img alt="${escapeHtmlText(altText)}" src="${escapeHtmlText(cardUrl)}" /></a>`,
        '  <br />',
        ...chipLines,
        '</p>',
      ].join('\n')
    }
  }
  return `[![${escapeMarkdownLabel(altText)}](${cardUrl})](${linkUrl})`
}

export function generateSideBySideSnippet(
  options: SnippetOptions,
  selectedTheme: ThemeName = 'auto'
): string {
  const kit = resolveKitModules(options)
  const active = kit.includeStore
    ? resolveActiveStores(options)
    : { appStore: false, playStore: false }
  const effectiveCardMode = resolveEffectiveCardMode(options, active)
  const user = encodeUrlSegmentForMarkdown(sanitizeUsername(options.githubUsername))
  const branchPath = encodeBranchPath(options.targetBranch)
  const baseUrl = `https://raw.githubusercontent.com/${user}/${user}/${branchPath}`
  const chipLines =
    options.includeAppLinks && kit.includeStore ? buildAppLinkChipsLines(options, '  ') : []

  if (kit.hasAnyKitModule) {
    const { header, gridRows, wideCards } = buildKitCardDescriptors(
      options,
      kit,
      active,
      effectiveCardMode
    )
    const totalGridCards = gridRows.reduce((sum, row) => sum + row.length, 0)
    const lines: string[] = ['<p align="left">']
    if (header) {
      lines.push(`  ${buildDescriptorImgLine(baseUrl, header, selectedTheme, 868)}`)
      if (gridRows.length > 0 || wideCards.length > 0) {
        lines.push('  <br />')
      }
    }
    const cardWidth = totalGridCards > 1 || header || wideCards.length > 0 ? 430 : undefined
    gridRows.forEach((row, rowIdx) => {
      if (rowIdx > 0) {
        lines.push('  <br />')
      }
      for (const card of row) {
        lines.push(`  ${buildDescriptorImgLine(baseUrl, card, selectedTheme, cardWidth)}`)
      }
    })
    wideCards.forEach((card, idx) => {
      if (gridRows.length > 0 || idx > 0) {
        lines.push('  <br />')
      }
      lines.push(`  ${buildDescriptorImgLine(baseUrl, card, selectedTheme, 868)}`)
    })
    if (chipLines.length > 0) {
      lines.push('  <br />', ...chipLines)
    }
    lines.push('</p>')
    return lines.join('\n')
  }

  if (active.appStore && active.playStore && effectiveCardMode !== 'unified') {
    const appCardUrl = `${baseUrl}/appstore-${selectedTheme}.svg`
    const playCardUrl = `${baseUrl}/playstore-${selectedTheme}.svg`
    const appAlt = escapeHtmlText(getDefaultAltText(options, 'appstore'))
    const playAlt = escapeHtmlText(getDefaultAltText(options, 'playstore'))
    const appLink = resolveCardLinkUrl(options, 'appstore')
    const playLink = resolveCardLinkUrl(options, 'playstore')

    return [
      '<p align="center">',
      `  <a href="${escapeHtmlText(appLink)}"><img width="430" alt="${appAlt}" src="${escapeHtmlText(appCardUrl)}" /></a>`,
      `  <a href="${escapeHtmlText(playLink)}"><img width="430" alt="${playAlt}" src="${escapeHtmlText(playCardUrl)}" /></a>`,
      ...(chipLines.length > 0 ? ['  <br />', ...chipLines] : []),
      '</p>',
    ].join('\n')
  }

  const singleStore: StoreKind =
    active.appStore && active.playStore ? 'unified' : active.playStore ? 'playstore' : 'appstore'
  const prefix = getStorePrefix(singleStore)
  const cardUrl = `${baseUrl}/${prefix}-${selectedTheme}.svg`
  const altText = escapeHtmlText(getDefaultAltText(options, singleStore))
  const linkUrl = resolveCardLinkUrl(options, singleStore)

  return [
    '<p align="center">',
    `  <a href="${escapeHtmlText(linkUrl)}"><img width="430" alt="${altText}" src="${escapeHtmlText(cardUrl)}" /></a>`,
    '  <!-- Place a second 495x195 profile card here with width="430" -->',
    ...(chipLines.length > 0 ? ['  <br />', ...chipLines] : []),
    '</p>',
  ].join('\n')
}
