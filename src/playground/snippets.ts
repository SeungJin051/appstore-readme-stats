import type { HideOption } from '@/services/itunes/schema'
import type { ThemeName } from '@/themes'

export const REPO_URL = 'https://github.com/SeungJin051/appstore-readme-stats'
export const ACTION_REF = 'SeungJin051/appstore-readme-stats@main'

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
}

function escapeYamlSingleQuoted(value: string): string {
  return value.replace(/'/g, "''")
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
      "          apps: '6473753684,6448311069,333903271' # Replace with your App Store app ID(s)"
    )
  }
  if (options.excludeApps && options.excludeApps.length > 0) {
    lines.push(`          exclude_apps: '${escapeYamlSingleQuoted(options.excludeApps.join(','))}'`)
  }

  const countries = options.countries.length > 0 ? options.countries : ['us']
  lines.push(`          countries: '${escapeYamlSingleQuoted(countries.join(','))}'`)

  const themes =
    options.themes.length > 0 ? options.themes : (['apple-light', 'github-dark'] as ThemeName[])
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

  return [
    `<a href="${REPO_URL}">`,
    '  <picture>',
    `    <source media="(prefers-color-scheme: dark)" srcset="${baseUrl}/appstore-${darkTheme}.svg" />`,
    `    <source media="(prefers-color-scheme: light)" srcset="${baseUrl}/appstore-${lightTheme}.svg" />`,
    `    <img alt="${altText.replace(/"/g, '&quot;')}" src="${baseUrl}/appstore-${lightTheme}.svg" />`,
    '  </picture>',
    '</a>',
  ].join('\n')
}

export function generateReadmeMarkdownSnippet(
  options: SnippetOptions,
  selectedTheme: ThemeName
): string {
  const user = sanitizeUsername(options.githubUsername)
  const branch = sanitizeBranch(options.targetBranch)
  const cardUrl = `https://raw.githubusercontent.com/${user}/${user}/${branch}/appstore-${selectedTheme}.svg`
  const altText = options.title?.trim() || 'App Store Developer Summary'
  return `[![${altText}](${cardUrl})](${REPO_URL})`
}

export function generateSideBySideSnippet(options: SnippetOptions): string {
  const user = sanitizeUsername(options.githubUsername)
  const branch = sanitizeBranch(options.targetBranch)
  const baseUrl = `https://raw.githubusercontent.com/${user}/${user}/${branch}`
  const darkTheme: ThemeName = options.themes.includes('apple-dark') ? 'apple-dark' : 'github-dark'
  const lightTheme: ThemeName = options.themes.includes('transparent')
    ? 'transparent'
    : 'apple-light'
  const altText = (options.title?.trim() || 'App Store Developer Summary').replace(/"/g, '&quot;')

  return [
    '<p align="center">',
    `  <a href="${REPO_URL}">`,
    '    <picture>',
    `      <source media="(prefers-color-scheme: dark)" srcset="${baseUrl}/appstore-${darkTheme}.svg" />`,
    `      <source media="(prefers-color-scheme: light)" srcset="${baseUrl}/appstore-${lightTheme}.svg" />`,
    `      <img width="49%" valign="top" alt="${altText}" src="${baseUrl}/appstore-${lightTheme}.svg" />`,
    '    </picture>',
    '  </a>',
    '  <!-- Place a second 495x195 profile card here with width="49%" valign="top" -->',
    '</p>',
  ].join('\n')
}
