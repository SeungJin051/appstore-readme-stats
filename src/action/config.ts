import { appendFileSync } from 'node:fs'
import { parsePortfolioInput, type PortfolioInput } from '@/services/itunes/schema'

export interface ActionConfig extends PortfolioInput {
  outputDir: string
  targetBranch: string
  commitMessage: string
  token: string
  fallbackOnError: boolean
  repository: string
  serverUrl: string
}

const VALID_BRANCH_REGEX = /^[A-Za-z0-9._/-]+$/

export function validateBranchName(branch: string): string {
  const trimmed = branch.trim()
  if (trimmed === '') return ''
  if (
    !VALID_BRANCH_REGEX.test(trimmed) ||
    trimmed.startsWith('-') ||
    trimmed.startsWith('/') ||
    trimmed.endsWith('/') ||
    trimmed.includes('..') ||
    trimmed.endsWith('.lock')
  ) {
    throw new Error(`Invalid target_branch name: "${trimmed}"`)
  }
  return trimmed
}

function getEnvInput(env: NodeJS.ProcessEnv, name: string, fallback = ''): string {
  const key = `INPUT_${name.toUpperCase()}`
  const value = env[key]
  return value !== undefined ? value.trim() : fallback
}

function parseBooleanInput(value: string): boolean {
  return value.trim().toLowerCase() === 'true'
}

export function parseActionConfig(env: NodeJS.ProcessEnv = process.env): ActionConfig {
  const portfolio = parsePortfolioInput({
    artistId: getEnvInput(env, 'artist_id'),
    apps: getEnvInput(env, 'apps'),
    excludeApps: getEnvInput(env, 'exclude_apps'),
    countries: getEnvInput(env, 'countries', 'us'),
    themes: getEnvInput(env, 'themes', 'apple-light,github-dark'),
    title: getEnvInput(env, 'title'),
    hide: getEnvInput(env, 'hide'),
  })

  const outputDir = getEnvInput(env, 'output_dir', 'dist/appstore-stats') || 'dist/appstore-stats'
  const targetBranch = validateBranchName(getEnvInput(env, 'target_branch', 'appstore-stats'))
  const commitMessage =
    getEnvInput(env, 'commit_message', 'chore: update App Store stats card') ||
    'chore: update App Store stats card'
  const token = getEnvInput(env, 'token') || env.GITHUB_TOKEN?.trim() || ''
  const fallbackOnError = parseBooleanInput(getEnvInput(env, 'fallback_on_error', 'false'))
  const repository = env.GITHUB_REPOSITORY?.trim() ?? ''
  const serverUrl = (env.GITHUB_SERVER_URL?.trim() || 'https://github.com').replace(/\/+$/, '')

  return {
    ...portfolio,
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
      if (next && !next.startsWith('--')) {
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
    INPUT_THEMES: flags.themes ?? 'apple-light,github-dark',
    INPUT_TITLE: flags.title ?? '',
    INPUT_HIDE: flags.hide ?? '',
    INPUT_OUTPUT_DIR: flags.output_dir ?? 'tmp/preview',
    INPUT_TARGET_BRANCH: flags.target_branch ?? '',
    INPUT_COMMIT_MESSAGE: flags.commit_message ?? 'chore: update App Store stats card',
    INPUT_FALLBACK_ON_ERROR: flags.fallback_on_error ?? 'false',
  }

  return parseActionConfig(envLike)
}

export function writeGitHubOutputs(
  outputs: Record<string, string>,
  githubOutputPath = process.env.GITHUB_OUTPUT
): void {
  if (!githubOutputPath) return
  const delimiter = 'EOF_APPSTORE_STATS'
  const lines: string[] = []
  for (const [key, value] of Object.entries(outputs)) {
    if (value.includes('\n')) {
      lines.push(`${key}<<${delimiter}\n${value}\n${delimiter}\n`)
    } else {
      lines.push(`${key}=${value}\n`)
    }
  }
  appendFileSync(githubOutputPath, lines.join(''), 'utf8')
}
