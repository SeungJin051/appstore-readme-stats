import { randomUUID } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import path from 'node:path'
import * as z from 'zod'
import { parseGitHubInput, type GitHubInput } from '@/services/github/schema'
import {
  normalizeRawPortfolioInput,
  PortfolioBaseSchema,
  type PortfolioInput,
} from '@/services/itunes/schema'
import { parsePlayStoreInput, type PlayStoreInput } from '@/services/playstore/schema'
import { parseMediaInput, type MediaInput } from '@/services/media/schema'
import {
  buildTechStackData,
  hasProfileHeaderInput,
  parseProfileKitInput,
  type ProfileKitInput,
} from '@/services/profile/schema'
import { parseWebProjectsInput, type WebProjectsInput } from '@/services/web/schema'
import { CARD_MODES, parseAppPairs, type AppPair, type CardMode } from '@/services/unified/merger'
import { validateBranchName } from '@/shared/branch'

export { validateBranchName }

export interface ActionConfig
  extends
    PortfolioInput,
    PlayStoreInput,
    GitHubInput,
    ProfileKitInput,
    MediaInput,
    WebProjectsInput {
  showDownloads: boolean
  cardMode: CardMode
  pairApps: AppPair[]
  outputDir: string
  targetBranch: string
  commitMessage: string
  token: string
  fallbackOnError: boolean
  repository: string
  serverUrl: string
}

export interface ParseActionConfigOptions {
  /** Allow absolute or outside-cwd outputDir (used for local CLI / test tmp directories). */
  allowOutsideCwd?: boolean
}

export function validateOutputDir(
  outputDir: string,
  options: ParseActionConfigOptions = {}
): string {
  const trimmed = outputDir.trim()
  if (!trimmed) {
    return 'dist/appstore-stats'
  }
  if (/[\0\r\n]/.test(trimmed)) {
    throw new Error('Invalid output_dir: control characters and newlines are not allowed')
  }
  if (!options.allowOutsideCwd) {
    const resolved = path.resolve(trimmed)
    const rel = path.relative(process.cwd(), resolved)
    if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
      throw new Error(`Invalid output_dir: "${trimmed}" must stay inside the workspace directory`)
    }
  }
  return trimmed
}

function getEnvInput(env: NodeJS.ProcessEnv, name: string, fallback = ''): string {
  const key = `INPUT_${name.toUpperCase()}`
  const value = env[key]
  return value !== undefined ? value.trim() : fallback
}

function parseBooleanInput(value: string): boolean {
  const normalized = value.trim().toLowerCase()
  if (normalized === '' || normalized === 'false') return false
  if (normalized === 'true') return true
  throw new Error(`Invalid boolean input "${value}" (expected "true" or "false")`)
}

function parseCardModeInput(value: string): CardMode {
  const normalized = (value.trim() || 'separate').toLowerCase()
  if ((CARD_MODES as readonly string[]).includes(normalized)) {
    return normalized as CardMode
  }
  throw new Error(`Invalid card_mode "${value}" (expected one of: ${CARD_MODES.join(', ')})`)
}

function validateServerUrl(rawUrl: string): string {
  const cleaned = (rawUrl.trim() || 'https://github.com').replace(/\/+$/, '')
  let parsed: URL
  try {
    parsed = new URL(cleaned)
  } catch {
    throw new Error(`Invalid GITHUB_SERVER_URL: "${rawUrl}"`)
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`Invalid GITHUB_SERVER_URL protocol: "${parsed.protocol}"`)
  }
  return cleaned
}

export function parseActionConfig(
  env: NodeJS.ProcessEnv = process.env,
  options: ParseActionConfigOptions = {}
): ActionConfig {
  const portfolio = PortfolioBaseSchema.parse(
    normalizeRawPortfolioInput({
      artistId: getEnvInput(env, 'artist_id'),
      apps: getEnvInput(env, 'apps'),
      excludeApps: getEnvInput(env, 'exclude_apps'),
      countries: getEnvInput(env, 'countries', 'us'),
      themes: getEnvInput(env, 'themes', 'auto'),
      title: getEnvInput(env, 'title'),
      hide: getEnvInput(env, 'hide'),
    })
  )

  const playStore = parsePlayStoreInput({
    playDeveloper: getEnvInput(env, 'play_developer'),
    playApps: getEnvInput(env, 'play_apps'),
    playExcludeApps: getEnvInput(env, 'play_exclude_apps'),
    playCountry: getEnvInput(env, 'play_country', 'us'),
    playLang: getEnvInput(env, 'play_lang', 'en'),
  })

  const github = parseGitHubInput({
    githubUsername: getEnvInput(env, 'github_username'),
    githubIncludePrivate: getEnvInput(env, 'github_include_private', 'false'),
    githubTitle: getEnvInput(env, 'github_title'),
    githubHide: getEnvInput(env, 'github_hide'),
    ossContributions: getEnvInput(env, 'oss_contributions', 'false'),
    ossTitle: getEnvInput(env, 'oss_title'),
    ossInclude: getEnvInput(env, 'oss_include'),
    ossExclude: getEnvInput(env, 'oss_exclude'),
    ossSort: getEnvInput(env, 'oss_sort', 'stars'),
  })

  const profileKit = parseProfileKitInput({
    profileName: getEnvInput(env, 'profile_name'),
    profileRole: getEnvInput(env, 'profile_role'),
    profileBio: getEnvInput(env, 'profile_bio'),
    profileStatus: getEnvInput(env, 'profile_status'),
    profileAvatar: getEnvInput(env, 'profile_avatar', 'false'),
    techStack: getEnvInput(env, 'tech_stack'),
    stackTitle: getEnvInput(env, 'stack_title'),
    stackSubtitle: getEnvInput(env, 'stack_subtitle'),
  })

  const media = parseMediaInput({
    mediaItems: getEnvInput(env, 'media_items'),
    mediaTitle: getEnvInput(env, 'media_title'),
    mediaLayout: getEnvInput(env, 'media_layout', 'card'),
    mediaInterval: getEnvInput(env, 'media_interval', '4'),
  })

  const web = parseWebProjectsInput({
    webProjects: getEnvInput(env, 'web_projects'),
    webLayout: getEnvInput(env, 'web_layout', 'card'),
  })

  const hasAppStore = Boolean(portfolio.artistId) || portfolio.apps.length > 0
  const hasPlayStore = Boolean(playStore.playDeveloper) || playStore.playApps.length > 0
  const hasGitHub = Boolean(github.githubUsername)
  const hasHeader = hasProfileHeaderInput(profileKit)
  const hasTechStack = Boolean(buildTechStackData(profileKit))
  const hasMedia = media.mediaSlides.length > 0
  const hasWeb = web.webProjects.length > 0

  if (
    !hasAppStore &&
    !hasPlayStore &&
    !hasGitHub &&
    !hasHeader &&
    !hasTechStack &&
    !hasMedia &&
    !hasWeb
  ) {
    throw new z.ZodError([
      {
        code: 'custom',
        path: [],
        message:
          'Provide at least one of artistId or apps (App Store), playDeveloper or playApps (Google Play), github_username (GitHub Stats), profile_name/profile_role/profile_bio (Profile Header), tech_stack (Tech Stack), media_items (Photo / Carousel), or web_projects (Web OG Cards)',
      },
    ])
  }

  const showDownloads = parseBooleanInput(getEnvInput(env, 'show_downloads', 'false'))
  const cardMode = parseCardModeInput(getEnvInput(env, 'card_mode', 'separate'))
  const pairApps = parseAppPairs(getEnvInput(env, 'pair_apps'))
  const outputDir = validateOutputDir(
    getEnvInput(env, 'output_dir', 'dist/appstore-stats'),
    options
  )
  const targetBranch = validateBranchName(getEnvInput(env, 'target_branch', 'appstore-stats'))
  const commitMessage =
    getEnvInput(env, 'commit_message', 'chore: update App Store stats card')
      .replace(/[\r\n]+/g, ' ')
      .trim() || 'chore: update App Store stats card'
  const token = getEnvInput(env, 'token') || env.GITHUB_TOKEN?.trim() || ''
  const fallbackOnError = parseBooleanInput(getEnvInput(env, 'fallback_on_error', 'false'))
  const repository = env.GITHUB_REPOSITORY?.trim() ?? ''
  const serverUrl = validateServerUrl(env.GITHUB_SERVER_URL ?? 'https://github.com')

  return {
    ...portfolio,
    ...playStore,
    ...github,
    ...profileKit,
    ...media,
    ...web,
    showDownloads,
    cardMode,
    pairApps,
    outputDir,
    targetBranch,
    commitMessage,
    token,
    fallbackOnError,
    repository,
    serverUrl,
  }
}

export function parseCliArgs(argv: string[]): ActionConfig {
  const flags: Record<string, string> = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (!arg || !arg.startsWith('--')) continue
    const eqIndex = arg.indexOf('=')
    if (eqIndex !== -1) {
      const key = arg.slice(2, eqIndex).replace(/-/g, '_')
      flags[key] = arg.slice(eqIndex + 1)
    } else {
      const key = arg.slice(2).replace(/-/g, '_')
      const next = argv[i + 1]
      if (next !== undefined && !next.startsWith('--')) {
        flags[key] = next
        i += 1
      } else {
        flags[key] = 'true'
      }
    }
  }

  const envLike: NodeJS.ProcessEnv = {
    INPUT_ARTIST_ID: flags.artist_id ?? '',
    INPUT_APPS: flags.apps ?? '',
    INPUT_EXCLUDE_APPS: flags.exclude_apps ?? '',
    INPUT_COUNTRIES: flags.countries ?? 'us',
    INPUT_PLAY_DEVELOPER: flags.play_developer ?? '',
    INPUT_PLAY_APPS: flags.play_apps ?? '',
    INPUT_PLAY_EXCLUDE_APPS: flags.play_exclude_apps ?? '',
    INPUT_PLAY_COUNTRY: flags.play_country ?? 'us',
    INPUT_PLAY_LANG: flags.play_lang ?? 'en',
    INPUT_SHOW_DOWNLOADS: flags.show_downloads ?? 'false',
    INPUT_CARD_MODE: flags.card_mode ?? 'separate',
    INPUT_PAIR_APPS: flags.pair_apps ?? '',
    INPUT_PROFILE_NAME: flags.profile_name ?? '',
    INPUT_PROFILE_ROLE: flags.profile_role ?? '',
    INPUT_PROFILE_BIO: flags.profile_bio ?? '',
    INPUT_PROFILE_STATUS: flags.profile_status ?? '',
    INPUT_PROFILE_AVATAR: flags.profile_avatar ?? 'false',
    INPUT_GITHUB_USERNAME: flags.github_username ?? '',
    INPUT_GITHUB_INCLUDE_PRIVATE: flags.github_include_private ?? 'false',
    INPUT_GITHUB_TITLE: flags.github_title ?? '',
    INPUT_GITHUB_HIDE: flags.github_hide ?? '',
    INPUT_OSS_CONTRIBUTIONS: flags.oss_contributions ?? 'false',
    INPUT_OSS_TITLE: flags.oss_title ?? '',
    INPUT_OSS_INCLUDE: flags.oss_include ?? '',
    INPUT_OSS_EXCLUDE: flags.oss_exclude ?? '',
    INPUT_OSS_SORT: flags.oss_sort ?? 'stars',
    INPUT_TECH_STACK: flags.tech_stack ?? '',
    INPUT_STACK_TITLE: flags.stack_title ?? '',
    INPUT_STACK_SUBTITLE: flags.stack_subtitle ?? '',
    INPUT_MEDIA_ITEMS: flags.media_items ?? '',
    INPUT_MEDIA_TITLE: flags.media_title ?? '',
    INPUT_MEDIA_LAYOUT: flags.media_layout ?? 'card',
    INPUT_MEDIA_INTERVAL: flags.media_interval ?? '4',
    INPUT_WEB_PROJECTS: flags.web_projects ?? '',
    INPUT_WEB_LAYOUT: flags.web_layout ?? 'card',
    INPUT_THEMES: flags.themes ?? 'auto',
    INPUT_TITLE: flags.title ?? '',
    INPUT_HIDE: flags.hide ?? '',
    INPUT_OUTPUT_DIR: flags.output_dir ?? 'tmp/preview',
    INPUT_TARGET_BRANCH: flags.target_branch ?? '',
    INPUT_COMMIT_MESSAGE: flags.commit_message ?? 'chore: update App Store stats card',
    INPUT_TOKEN: flags.token ?? '',
    INPUT_FALLBACK_ON_ERROR: flags.fallback_on_error ?? 'false',
    GITHUB_TOKEN: process.env.GITHUB_TOKEN,
    GITHUB_REPOSITORY: process.env.GITHUB_REPOSITORY,
    GITHUB_SERVER_URL: process.env.GITHUB_SERVER_URL,
  }

  return parseActionConfig(envLike, { allowOutsideCwd: true })
}

export function writeGitHubOutputs(
  outputs: Record<string, string>,
  githubOutputPath = process.env.GITHUB_OUTPUT
): void {
  if (!githubOutputPath) return
  const lines: string[] = []
  for (const [key, value] of Object.entries(outputs)) {
    if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(key)) {
      throw new Error(`Invalid GitHub output key: "${key}"`)
    }
    if (/[\r\n]/.test(value)) {
      let delimiter = `ghadelimiter_${randomUUID()}`
      while (value.includes(delimiter)) {
        delimiter = `ghadelimiter_${randomUUID()}`
      }
      lines.push(`${key}<<${delimiter}\n${value}\n${delimiter}\n`)
    } else {
      lines.push(`${key}=${value}\n`)
    }
  }
  appendFileSync(githubOutputPath, lines.join(''), 'utf8')
}

export function escapeGitHubCommandData(value: string): string {
  return value.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')
}

export function formatActionError(error: unknown): string {
  if (error instanceof z.ZodError) {
    return error.issues
      .map(issue => `${issue.path.join('.') || 'input'}: ${issue.message}`)
      .join('; ')
  }
  return error instanceof Error ? error.message : String(error)
}
