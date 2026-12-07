import type { HideOption } from '@/services/itunes/schema'
import type { ThemeName } from '@/themes'

export const REPO_URL = 'https://github.com/SeungJin051/appstore-readme-stats'
export const ACTION_REF = 'SeungJin051/appstore-readme-stats@main'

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
}

const MAX_SNIPPET_APP_LINKS = 6

function escapeYamlSingleQuoted(value: string): string {
  return value.replace(/'/g, "''")
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escapeMarkdownLabel(value: string): string {
  return value.replace(/([\\[\]])/g, '\\$1')
}

function sanitizeCountry(country?: string): string {
  const normalized = (country ?? 'us').trim().toLowerCase()
  return /^[a-z]{2}$/.test(normalized) ? normalized : 'us'
}

export function normalizeGitHubUsername(username: string): string {
  return username.trim().replace(/^@/, '')
}

function sanitizeUsername(username: string): string {
  return normalizeGitHubUsername(username) || 'YOUR_USERNAME'
}

function sanitizeBranch(branch: string): string {
  const cleaned = branch.trim()
  return cleaned || 'appstore-stats'
}

export function buildAppStoreAppUrl(trackId: number | string, country = 'us'): string {
  return `https://apps.apple.com/${sanitizeCountry(country)}/app/id${trackId}`
}

export function buildAppStoreDeveloperUrl(artistId: string, country = 'us'): string {
  return `https://apps.apple.com/${sanitizeCountry(country)}/developer/id${artistId}`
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
    return options.appLinks.slice(0, MAX_SNIPPET_APP_LINKS).map(app => ({
      label: app.trackName,
      url: buildAppStoreAppUrl(app.trackId, primaryCountry),
    }))
  }
  return options.apps.slice(0, MAX_SNIPPET_APP_LINKS).map(id => ({
    label: `App #${id}`,
    url: buildAppStoreAppUrl(id, primaryCountry),
  }))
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
    .map(entry => `  <a href="${entry.url}">${escapeHtmlText(entry.label)}</a>`)
    .join(' ·\n')
  const tag = centered ? '<p align="center">' : '<p>'
  return `${tag}\n${links}\n</p>`
}

export interface GitHubQuickLinks {
  isReady: boolean
  username: string
  createWorkflowUrl: string
  actionsTabUrl: string
  editReadmeUrl: string
  permissionsUrl: string
}

export function buildGitHubQuickLinks(githubUsername: string): GitHubQuickLinks {
  const username = normalizeGitHubUsername(githubUsername)
  const isReady = /^[A-Za-z0-9-]+$/.test(username)
  const user = isReady ? username : 'YOUR_USERNAME'
  const repoBase = `https://github.com/${user}/${user}`

  return {
    isReady,
    username: user,
    createWorkflowUrl: `${repoBase}/new/main?filename=.github/workflows/appstore-stats.yml`,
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
    '  schedule:',
    "    - cron: '0 0 * * *'",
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

  if (options.artistId) {
    lines.push(`          artist_id: '${escapeYamlSingleQuoted(options.artistId)}'`)
  }
  if (options.apps.length > 0) {
    lines.push(`          apps: '${escapeYamlSingleQuoted(options.apps.join(','))}'`)
  } else if (!options.artistId) {
    lines.push(
      "          artist_id: '281956209' # Replace with your App Store developer ID (or use apps)"
    )
  }
  if (options.excludeApps && options.excludeApps.length > 0) {
    lines.push(`          exclude_apps: '${escapeYamlSingleQuoted(options.excludeApps.join(','))}'`)
  }

  const countries = options.countries.length > 0 ? options.countries : ['us']
  lines.push(`          countries: '${escapeYamlSingleQuoted(countries.join(','))}'`)

  const themes = options.themes.length > 0 ? options.themes : (['auto'] as ThemeName[])
  lines.push(`          themes: '${escapeYamlSingleQuoted(themes.join(','))}'`)

  if (options.title?.trim()) {
    lines.push(`          title: '${escapeYamlSingleQuoted(options.title.trim())}'`)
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
  const user = sanitizeUsername(options.githubUsername)
  const branch = sanitizeBranch(options.targetBranch)
  const baseUrl = `https://raw.githubusercontent.com/${user}/${user}/${branch}`
  const darkTheme: ThemeName = options.themes.includes('apple-dark') ? 'apple-dark' : 'github-dark'
  const lightTheme: ThemeName = options.themes.includes('transparent')
    ? 'transparent'
    : 'apple-light'
  const altText = options.title?.trim() || 'App Store Developer Summary'
  const linkUrl = resolveCardLinkUrl(options)

  const picture = [
    `<a href="${linkUrl}">`,
    '  <picture>',
    `    <source media="(prefers-color-scheme: dark)" srcset="${baseUrl}/appstore-${darkTheme}.svg" />`,
    `    <source media="(prefers-color-scheme: light)" srcset="${baseUrl}/appstore-${lightTheme}.svg" />`,
    `    <img alt="${escapeHtmlText(altText)}" src="${baseUrl}/appstore-${lightTheme}.svg" />`,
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
  const user = sanitizeUsername(options.githubUsername)
  const branch = sanitizeBranch(options.targetBranch)
  const cardUrl = `https://raw.githubusercontent.com/${user}/${user}/${branch}/appstore-${selectedTheme}.svg`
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
  const user = sanitizeUsername(options.githubUsername)
  const branch = sanitizeBranch(options.targetBranch)
  const cardUrl = `https://raw.githubusercontent.com/${user}/${user}/${branch}/appstore-${selectedTheme}.svg`
  const altText = escapeHtmlText(options.title?.trim() || 'App Store Developer Summary')
  const linkUrl = resolveCardLinkUrl(options)

  const block = [
    '<p align="center">',
    `  <a href="${linkUrl}">`,
    `    <img width="49%" valign="top" alt="${altText}" src="${cardUrl}" />`,
    '  </a>',
    '  <!-- Place a second 495x195 profile card here with width="49%" valign="top" -->',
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
