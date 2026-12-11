import * as z from 'zod'
import { GITHUB_HANDLE_REGEX, normalizeGitHubHandle } from './schema'

export interface GitHubLanguageStat {
  name: string
  color: string
  percentage: number
}

export interface GitHubStatsSummary {
  username: string
  name: string
  avatarUrl?: string
  totalStars: number
  /** Commits in the last 12 months (GraphQL only; undefined when fetched via unauthenticated REST) */
  totalCommits?: number
  /** Total Pull Requests authored (GraphQL only; undefined when fetched via unauthenticated REST) */
  totalPRs?: number
  /** Total Issues opened (GraphQL only; undefined when fetched via unauthenticated REST) */
  totalIssues?: number
  /** Total contributions in the last 12 months (GraphQL only) */
  totalContributions?: number
  publicRepos: number
  followers: number
  sinceYear?: number
  topLanguages: GitHubLanguageStat[]
  source: 'graphql' | 'rest'
}

export interface FetchGitHubStatsOptions {
  token?: string
  includePrivate?: boolean
  fetchImpl?: typeof fetch
  timeoutMs?: number
  apiBaseUrl?: string
}

const DEFAULT_API_BASE = 'https://api.github.com'
const DEFAULT_TIMEOUT_MS = 10_000
const MAX_LANGUAGES = 4

export const GITHUB_LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Swift: '#f05138',
  Kotlin: '#a97bff',
  Dart: '#00b4ab',
  Python: '#3572a5',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  'C++': '#f34b7d',
  'C#': '#178600',
  C: '#555555',
  'Objective-C': '#438eff',
  Ruby: '#701516',
  PHP: '#4f5d95',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  Shell: '#89e051',
  SQL: '#e38c00',
  Scala: '#c22d40',
  Elixir: '#6e4a7e',
  Zig: '#ec915c',
}

const DEFAULT_LANGUAGE_COLOR = '#8e8e93'

export function resolveLanguageColor(name: string, apiColor?: string | null): string {
  if (apiColor && /^#[0-9a-f]{6}$/i.test(apiColor)) {
    return apiColor
  }
  return GITHUB_LANGUAGE_COLORS[name] ?? DEFAULT_LANGUAGE_COLOR
}

const GITHUB_STATS_GRAPHQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    avatarUrl(size: 160)
    createdAt
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
      }
    }
    pullRequests(first: 1) {
      totalCount
    }
    issues(first: 1) {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 6, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`.trim()

const GraphQLResponseSchema = z.object({
  data: z
    .object({
      user: z
        .object({
          login: z.string().min(1),
          name: z.string().nullable().optional(),
          avatarUrl: z.string().url().optional().catch(undefined),
          createdAt: z.string().optional(),
          followers: z.object({ totalCount: z.number().int().nonnegative() }),
          contributionsCollection: z.object({
            totalCommitContributions: z.number().int().nonnegative(),
            totalPullRequestContributions: z.number().int().nonnegative(),
            totalIssueContributions: z.number().int().nonnegative(),
            restrictedContributionsCount: z.number().int().nonnegative().optional().default(0),
            contributionCalendar: z
              .object({
                totalContributions: z.number().int().nonnegative(),
              })
              .optional(),
          }),
          pullRequests: z.object({ totalCount: z.number().int().nonnegative() }),
          issues: z.object({ totalCount: z.number().int().nonnegative() }),
          repositories: z.object({
            totalCount: z.number().int().nonnegative(),
            nodes: z.array(
              z
                .object({
                  stargazerCount: z.number().int().nonnegative(),
                  languages: z
                    .object({
                      edges: z.array(
                        z.object({
                          size: z.number().int().nonnegative(),
                          node: z.object({
                            name: z.string().min(1),
                            color: z.string().nullable().optional(),
                          }),
                        })
                      ),
                    })
                    .optional(),
                })
                .nullable()
            ),
          }),
        })
        .nullable(),
    })
    .optional(),
  errors: z.array(z.object({ message: z.string() })).optional(),
})

const RestUserSchema = z.object({
  login: z.string().min(1),
  name: z.string().nullable().optional(),
  avatar_url: z.string().url().optional().catch(undefined),
  public_repos: z.number().int().nonnegative().default(0),
  followers: z.number().int().nonnegative().default(0),
  created_at: z.string().optional(),
})

const RestRepoSchema = z.object({
  fork: z.boolean().optional().default(false),
  stargazers_count: z.number().int().nonnegative().optional().default(0),
  language: z.string().nullable().optional(),
})

function parseYear(isoDate?: string): number | undefined {
  if (!isoDate) return undefined
  const year = new Date(isoDate).getUTCFullYear()
  return Number.isFinite(year) && year >= 2008 && year <= 2100 ? year : undefined
}

function normalizeTopLanguages(
  totals: Map<string, { weight: number; color: string }>
): GitHubLanguageStat[] {
  const entries = [...totals.entries()]
    .filter(([, entry]) => entry.weight > 0)
    .sort((a, b) => b[1].weight - a[1].weight)

  if (entries.length === 0) return []

  const totalWeight = entries.reduce((sum, [, entry]) => sum + entry.weight, 0)
  if (totalWeight <= 0) return []

  const top = entries.slice(0, MAX_LANGUAGES)
  return top.map(([name, entry]) => ({
    name,
    color: entry.color,
    percentage: Math.max(1, Math.round((entry.weight / totalWeight) * 100)),
  }))
}

async function fetchViaGraphQL(
  username: string,
  token: string,
  options: {
    includePrivate: boolean
    fetchImpl: typeof fetch
    timeoutMs: number
    apiBaseUrl: string
  }
): Promise<GitHubStatsSummary> {
  const response = await options.fetchImpl(`${options.apiBaseUrl}/graphql`, {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/vnd.github+json',
      'User-Agent': 'appstore-readme-stats',
    },
    body: JSON.stringify({
      query: GITHUB_STATS_GRAPHQL_QUERY,
      variables: { login: username },
    }),
    signal: AbortSignal.timeout(options.timeoutMs),
  })

  if (!response.ok) {
    throw new Error(`GitHub GraphQL API responded with HTTP ${response.status}`)
  }

  const rawJson: unknown = await response.json()
  const parsed = GraphQLResponseSchema.safeParse(rawJson)
  if (!parsed.success) {
    throw new Error('Unexpected GitHub GraphQL response payload')
  }
  if (parsed.data.errors && parsed.data.errors.length > 0 && !parsed.data.data?.user) {
    throw new Error(parsed.data.errors[0]?.message || 'GitHub GraphQL query failed')
  }

  const user = parsed.data.data?.user
  if (!user) {
    throw new Error(`GitHub user "${username}" not found`)
  }

  let totalStars = 0
  const languageWeights = new Map<string, { weight: number; color: string }>()

  for (const repo of user.repositories.nodes) {
    if (!repo) continue
    totalStars += repo.stargazerCount
    for (const edge of repo.languages?.edges ?? []) {
      const langName = edge.node.name
      const prev = languageWeights.get(langName)
      languageWeights.set(langName, {
        weight: (prev?.weight ?? 0) + edge.size,
        color: prev?.color ?? resolveLanguageColor(langName, edge.node.color),
      })
    }
  }

  const cc = user.contributionsCollection
  const totalCommits =
    cc.totalCommitContributions + (options.includePrivate ? cc.restrictedContributionsCount : 0)

  return {
    username: user.login,
    name: user.name?.trim() || user.login,
    avatarUrl: user.avatarUrl,
    totalStars,
    totalCommits,
    totalPRs: user.pullRequests.totalCount,
    totalIssues: user.issues.totalCount,
    totalContributions: cc.contributionCalendar?.totalContributions ?? totalCommits,
    publicRepos: user.repositories.totalCount,
    followers: user.followers.totalCount,
    sinceYear: parseYear(user.createdAt),
    topLanguages: normalizeTopLanguages(languageWeights),
    source: 'graphql',
  }
}

export async function fetchGitHubStatsViaRest(
  username: string,
  options: {
    token?: string
    fetchImpl?: typeof fetch
    timeoutMs?: number
    apiBaseUrl?: string
  } = {}
): Promise<GitHubStatsSummary> {
  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const apiBaseUrl = (options.apiBaseUrl ?? DEFAULT_API_BASE).replace(/\/+$/, '')

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'appstore-readme-stats',
  }
  if (options.token) {
    headers.Authorization = `bearer ${options.token}`
  }

  const encodedUser = encodeURIComponent(username)
  const [userRes, reposRes] = await Promise.all([
    fetchImpl(`${apiBaseUrl}/users/${encodedUser}`, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    }),
    fetchImpl(`${apiBaseUrl}/users/${encodedUser}/repos?per_page=100&type=owner&sort=updated`, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    }),
  ])

  if (userRes.status === 404) {
    throw new Error(`GitHub user "${username}" not found`)
  }
  if (!userRes.ok) {
    throw new Error(`GitHub REST API responded with HTTP ${userRes.status}`)
  }

  const userJson: unknown = await userRes.json()
  const userParsed = RestUserSchema.safeParse(userJson)
  if (!userParsed.success) {
    throw new Error('Unexpected GitHub user REST response payload')
  }

  let totalStars = 0
  const languageWeights = new Map<string, { weight: number; color: string }>()

  if (reposRes.ok) {
    const reposJson: unknown = await reposRes.json()
    if (Array.isArray(reposJson)) {
      for (const item of reposJson) {
        const repo = RestRepoSchema.safeParse(item)
        if (!repo.success || repo.data.fork) continue
        totalStars += repo.data.stargazers_count
        if (repo.data.language) {
          const langName = repo.data.language
          const prev = languageWeights.get(langName)
          languageWeights.set(langName, {
            weight: (prev?.weight ?? 0) + 1,
            color: prev?.color ?? resolveLanguageColor(langName),
          })
        }
      }
    }
  }

  const user = userParsed.data
  return {
    username: user.login,
    name: user.name?.trim() || user.login,
    avatarUrl: user.avatar_url,
    totalStars,
    publicRepos: user.public_repos,
    followers: user.followers,
    sinceYear: parseYear(user.created_at),
    topLanguages: normalizeTopLanguages(languageWeights),
    source: 'rest',
  }
}

/**
 * Fetches GitHub developer stats using GraphQL when a token is available (inside GitHub Actions),
 * automatically falling back to the unauthenticated public REST API for local CLI/browser use.
 */
export async function fetchGitHubStats(
  rawUsername: string,
  options: FetchGitHubStatsOptions = {}
): Promise<GitHubStatsSummary> {
  const username = normalizeGitHubHandle(rawUsername)
  if (!username || !GITHUB_HANDLE_REGEX.test(username)) {
    throw new Error(`Invalid GitHub username: "${rawUsername}"`)
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const apiBaseUrl = (options.apiBaseUrl ?? DEFAULT_API_BASE).replace(/\/+$/, '')
  const token = options.token?.trim()

  if (token) {
    try {
      return await fetchViaGraphQL(username, token, {
        includePrivate: Boolean(options.includePrivate),
        fetchImpl,
        timeoutMs,
        apiBaseUrl,
      })
    } catch (error) {
      // If the user explicitly does not exist, don't mask it with a redundant REST call
      const message = error instanceof Error ? error.message : ''
      if (/not found/i.test(message)) {
        throw error
      }
      // Otherwise fall back to public REST (e.g. restricted token permissions)
      return fetchGitHubStatsViaRest(username, {
        fetchImpl,
        timeoutMs,
        apiBaseUrl,
      })
    }
  }

  return fetchGitHubStatsViaRest(username, {
    fetchImpl,
    timeoutMs,
    apiBaseUrl,
  })
}
