import type { HideOption } from '@/services/itunes/schema'
import { isValidBranchName } from '@/shared/branch'
import { getThemeAppearance, type ThemeName } from '@/themes'

export const REPO_URL = 'https://github.com/SeungJin051/appstore-readme-stats'
export const ACTION_REF = 'SeungJin051/appstore-readme-stats@v1'

export type CardLinkTarget = 'repo' | 'appstore'

export interface AppLinkItem {
  trackId: number
  trackName: string
}

export interface SnippetOptions {
  githubUsername: string
  artistId?: string
  apps: string[]
  excludeApps?: string[]
  countries: string[]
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

function sanitizeCountry(country?: string): string {
  const normalized = (country ?? 'us').trim().toLowerCase()
  return /^[a-z]{2}$/.test(normalized) ? normalized : 'us'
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

export function resolveCardLinkUrl(options: SnippetOptions): string {
  if (options.cardLinkTarget !== 'appstore') {
    return REPO_URL
  }
  const primaryCountry = sanitizeCountry(options.countries[0])
  if (options.artistId) {
    return buildAppStoreDeveloperUrl(options.artistId, primaryCountry)
  }
  if (options.apps.length > 0 && options.apps[0]) {
    return buildAppStoreAppUrl(options.apps[0], primaryCountry)
  }
  if (options.sampleArtistId) {
    return buildAppStoreDeveloperUrl(options.sampleArtistId, primaryCountry)
  }
  if (options.appLinks && options.appLinks.length > 0 && options.appLinks[0]) {
    return buildAppStoreAppUrl(options.appLinks[0].trackId, primaryCountry)
  }
  return REPO_URL
}

export function resolveAppLinkEntries(
  options: SnippetOptions
): Array<{ label: string; url: string }> {
  const primaryCountry = sanitizeCountry(options.countries[0])
  if (options.appLinks && options.appLinks.length > 0) {
    return options.appLinks
      .slice(0, MAX_SNIPPET_APP_LINKS)
      .map(app => {
        const safeId = sanitizeNumericId(app.trackId)
        if (!safeId) return null
        return {
          label: stripControlChars(app.trackName) || `App #${safeId}`,
          url: buildAppStoreAppUrl(safeId, primaryCountry),
        }
      })
      .filter((item): item is { label: string; url: string } => item !== null)
  }
  return options.apps
    .slice(0, MAX_SNIPPET_APP_LINKS)
    .map(id => {
      const safeId = sanitizeNumericId(id)
      if (!safeId) return null
      return {
        label: `App #${safeId}`,
        url: buildAppStoreAppUrl(safeId, primaryCountry),
      }
    })
    .filter((item): item is { label: string; url: string } => item !== null)
}

function buildAppLinksMarkdown(options: SnippetOptions): string {
  const entries = resolveAppLinkEntries(options)
  if (entries.length === 0) return ''
  return entries.map(entry => `[${escapeMarkdownLabel(entry.label)}](${entry.url})`).join(' · ')
}

function buildAppLinksHtml(options: SnippetOptions, centered = false): string {
  const entries = resolveAppLinkEntries(options)
  if (entries.length === 0) return ''
  const links = entries
    .map(entry => `  <a href="${escapeHtmlText(entry.url)}">${escapeHtmlText(entry.label)}</a>`)
    .join(' ·\n')
  const tag = centered ? '<p align="center">' : '<p>'
  return `${tag}\n${links}\n</p>`
}

export interface GitHubQuickLinks {
  isReady: boolean
  username: string
  profileRepoUrl: string
  createWorkflowUrl: string
  actionsTabUrl: string
  editReadmeUrl: string
  permissionsUrl: string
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
  }
}

export function generateWorkflowYaml(options: SnippetOptions): string {
  const lines: string[] = [
    'name: Update App Store Stats',
    '',
    'on:',
    '  push:',
    '    paths:',
    "      - '.github/workflows/*.yml'",
    "      - '.github/workflows/*.yaml'",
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
    `      - uses: ${ACTION_REF}`,
    '        with:',
  ]

  const safeArtistId = options.artistId ? sanitizeNumericId(options.artistId) : null
  const safeApps = options.apps
    .map(id => sanitizeNumericId(id))
    .filter((id): id is string => id !== null)
  const safeExcludeApps = (options.excludeApps ?? [])
    .map(id => sanitizeNumericId(id))
    .filter((id): id is string => id !== null)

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

  const themes = options.themes.length > 0 ? options.themes : (['auto'] as ThemeName[])
  lines.push(`          themes: '${escapeYamlSingleQuoted(themes.join(','))}'`)

  const safeTitle = options.title ? stripControlChars(options.title) : ''
  if (safeTitle) {
    lines.push(`          title: '${escapeYamlSingleQuoted(safeTitle)}'`)
  }
  if (options.hide.length > 0) {
    lines.push(`          hide: '${escapeYamlSingleQuoted(options.hide.join(','))}'`)
  }

  lines.push(
    `          target_branch: '${escapeYamlSingleQuoted(sanitizeBranch(options.targetBranch))}'`
  )

  return lines.join('\n')
}

export function generateReadmePictureSnippet(options: SnippetOptions): string {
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
  const altText = options.title?.trim() || 'App Store Developer Summary'
  const linkUrl = resolveCardLinkUrl(options)

  const picture = [
    `<a href="${escapeHtmlText(linkUrl)}">`,
    '  <picture>',
    `    <source media="(prefers-color-scheme: dark)" srcset="${escapeHtmlText(`${baseUrl}/appstore-${darkTheme}.svg`)}" />`,
    `    <source media="(prefers-color-scheme: light)" srcset="${escapeHtmlText(`${baseUrl}/appstore-${lightTheme}.svg`)}" />`,
    `    <img alt="${escapeHtmlText(altText)}" src="${escapeHtmlText(`${baseUrl}/appstore-${lightTheme}.svg`)}" />`,
    '  </picture>',
    '</a>',
  ].join('\n')

  if (options.includeAppLinks) {
    const appLinksHtml = buildAppLinksHtml(options, false)
    if (appLinksHtml) {
      return `${picture}\n\n${appLinksHtml}`
    }
  }
  return picture
}

export function generateReadmeMarkdownSnippet(
  options: SnippetOptions,
  selectedTheme: ThemeName
): string {
  const user = encodeUrlSegmentForMarkdown(sanitizeUsername(options.githubUsername))
  const branchPath = encodeBranchPath(options.targetBranch)
  const cardUrl = `https://raw.githubusercontent.com/${user}/${user}/${branchPath}/appstore-${selectedTheme}.svg`
  const altText = options.title?.trim() || 'App Store Developer Summary'
  const linkUrl = resolveCardLinkUrl(options)
  const cardLine = `[![${escapeMarkdownLabel(altText)}](${cardUrl})](${linkUrl})`

  if (options.includeAppLinks) {
    const linksLine = buildAppLinksMarkdown(options)
    if (linksLine) {
      return `${cardLine}\n\n${linksLine}`
    }
  }
  return cardLine
}

export function generateSideBySideSnippet(
  options: SnippetOptions,
  selectedTheme: ThemeName = 'auto'
): string {
  const user = encodeUrlSegmentForMarkdown(sanitizeUsername(options.githubUsername))
  const branchPath = encodeBranchPath(options.targetBranch)
  const cardUrl = `https://raw.githubusercontent.com/${user}/${user}/${branchPath}/appstore-${selectedTheme}.svg`
  const altText = escapeHtmlText(options.title?.trim() || 'App Store Developer Summary')
  const linkUrl = resolveCardLinkUrl(options)

  const block = [
    '<p align="center">',
    `  <a href="${escapeHtmlText(linkUrl)}"><img width="430" alt="${altText}" src="${escapeHtmlText(cardUrl)}" /></a>`,
    '  <!-- Place a second 495x195 profile card here with width="430" -->',
    '</p>',
  ].join('\n')

  if (options.includeAppLinks) {
    const appLinksHtml = buildAppLinksHtml(options, true)
    if (appLinksHtml) {
      return `${block}\n\n${appLinksHtml}`
    }
  }
  return block
}
