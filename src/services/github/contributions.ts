import * as z from 'zod'
import { fetchIconAsDataUri } from '@/services/iconFetcher'
import { resolveLanguageColor } from './fetcher'
import { GITHUB_HANDLE_REGEX, normalizeGitHubHandle, type OssSortOption } from './schema'

export interface OssContributedRepo {
  /** Full "owner/repo" slug */
  nameWithOwner: string
  owner: string
  name: string
  stars: number
  mergedPRs: number
  language?: string
  languageColor?: string
  ownerAvatarUrl?: string
  ownerAvatarDataUri?: string
}

export interface OssContributionsSummary {
  username: string
  totalRepos: number
  totalMergedPRs: number
  repos: OssContributedRepo[]
  source: 'graphql' | 'rest'
}

export interface FetchOssContributionsOptions {
  token?: string
  include?: string[]
  exclude?: string[]
  sort?: OssSortOption
  maxRepos?: number
  fetchImpl?: typeof fetch
  timeoutMs?: number
  apiBaseUrl?: string
}

const DEFAULT_API_BASE = 'https://api.github.com'
const DEFAULT_TIMEOUT_MS = 10_000
const MAX_FEATURED_REPOS = 4
const MAX_REST_ENRICH_REPOS = 8
const MAX_REST_ENRICH_CAP = 12

const OSS_CONTRIBUTIONS_GRAPHQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    pullRequests(
      first: 100
      states: MERGED
      orderBy: { field: CREATED_AT, direction: DESC }
    ) {
      nodes {
        repository {
          nameWithOwner
          name
          stargazerCount
          isPrivate
          isFork
          primaryLanguage {
            name
            color
          }
          owner {
            login
            avatarUrl(size: 96)
          }
        }
      }
    }
  }
}
`.trim()

const GraphQLOssResponseSchema = z.object({
  data: z
    .object({
      user: z
        .object({
          login: z.string().min(1),
          pullRequests: z.object({
            nodes: z.array(
              z
                .object({
                  repository: z
                    .object({
                      nameWithOwner: z.string().min(1),
                      name: z.string().min(1),
                      stargazerCount: z.number().int().nonnegative(),
                      isPrivate: z.boolean(),
                      isFork: z.boolean().optional().default(false),
                      primaryLanguage: z
                        .object({
                          name: z.string().min(1),
                          color: z.string().nullable().optional(),
                        })
                        .nullable()
                        .optional(),
                      owner: z.object({
                        login: z.string().min(1),
                        avatarUrl: z.string().url().optional().catch(undefined),
                      }),
                    })
                    .nullable()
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

const RestSearchResponseSchema = z.object({
  total_count: z.number().int().nonnegative().optional().default(0),
  items: z
    .array(
      z.object({
        repository_url: z.string().url(),
      })
    )
    .default([]),
})

const RestRepoDetailSchema = z.object({
  full_name: z.string().min(1),
  name: z.string().min(1),
  private: z.boolean().optional().default(false),
  stargazers_count: z.number().int().nonnegative().optional().default(0),
  language: z.string().nullable().optional(),
  owner: z
    .object({
      login: z.string().min(1),
      avatar_url: z.string().url().optional().catch(undefined),
    })
    .optional(),
})

function isIncludedRepo(nameWithOwner: string, owner: string, includeSet: Set<string>): boolean {
  if (includeSet.size === 0) return true
  return includeSet.has(nameWithOwner.toLowerCase()) || includeSet.has(owner.toLowerCase())
}

function isExcludedRepo(nameWithOwner: string, owner: string, excludeSet: Set<string>): boolean {
  if (excludeSet.size === 0) return false
  return excludeSet.has(nameWithOwner.toLowerCase()) || excludeSet.has(owner.toLowerCase())
}

function sortContributedRepos(
  repos: OssContributedRepo[],
  sort: OssSortOption
): OssContributedRepo[] {
  return [...repos].sort((a, b) => {
    if (sort === 'prs') {
      if (b.mergedPRs !== a.mergedPRs) return b.mergedPRs - a.mergedPRs
      if (b.stars !== a.stars) return b.stars - a.stars
    } else {
      if (b.stars !== a.stars) return b.stars - a.stars
      if (b.mergedPRs !== a.mergedPRs) return b.mergedPRs - a.mergedPRs
    }
    return a.nameWithOwner.localeCompare(b.nameWithOwner)
  })
}

async function fetchOssViaGraphQL(
  username: string,
  token: string,
  options: {
    includeSet: Set<string>
    excludeSet: Set<string>
    sort: OssSortOption
    maxRepos: number
    fetchImpl: typeof fetch
    timeoutMs: number
    apiBaseUrl: string
  }
): Promise<OssContributionsSummary> {
  const response = await options.fetchImpl(`${options.apiBaseUrl}/graphql`, {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/vnd.github+json',
      'User-Agent': 'appstore-readme-stats',
    },
    body: JSON.stringify({
      query: OSS_CONTRIBUTIONS_GRAPHQL_QUERY,
      variables: { login: username },
    }),
    signal: AbortSignal.timeout(options.timeoutMs),
  })

  if (!response.ok) {
    throw new Error(`GitHub GraphQL API responded with HTTP ${response.status}`)
  }

  const rawJson: unknown = await response.json()
  const parsed = GraphQLOssResponseSchema.safeParse(rawJson)
  if (!parsed.success) {
    throw new Error('Unexpected GitHub GraphQL OSS contributions payload')
  }
  if (parsed.data.errors && parsed.data.errors.length > 0 && !parsed.data.data?.user) {
    throw new Error(parsed.data.errors[0]?.message || 'GitHub GraphQL query failed')
  }

  const user = parsed.data.data?.user
  if (!user) {
    throw new Error(`GitHub user "${username}" not found`)
  }

  const lowerUser = user.login.toLowerCase()
  const grouped = new Map<string, OssContributedRepo>()
  let totalMergedPRs = 0

  for (const node of user.pullRequests.nodes) {
    const repo = node?.repository
    if (!repo || repo.isPrivate) continue
    const owner = repo.owner.login
    if (owner.toLowerCase() === lowerUser) continue
    if (!isIncludedRepo(repo.nameWithOwner, owner, options.includeSet)) continue
    if (isExcludedRepo(repo.nameWithOwner, owner, options.excludeSet)) continue

    totalMergedPRs += 1
    const key = repo.nameWithOwner.toLowerCase()
    const existing = grouped.get(key)
    if (existing) {
      existing.mergedPRs += 1
    } else {
      const langName = repo.primaryLanguage?.name
      grouped.set(key, {
        nameWithOwner: repo.nameWithOwner,
        owner,
        name: repo.name,
        stars: repo.stargazerCount,
        mergedPRs: 1,
        language: langName,
        languageColor: langName
          ? resolveLanguageColor(langName, repo.primaryLanguage?.color)
          : undefined,
        ownerAvatarUrl: repo.owner.avatarUrl,
      })
    }
  }

  const sorted = sortContributedRepos([...grouped.values()], options.sort)
  return {
    username: user.login,
    totalRepos: sorted.length,
    totalMergedPRs,
    repos: sorted.slice(0, options.maxRepos),
    source: 'graphql',
  }
}

/**
 * Unauthenticated REST fallback for both Action (when token lacks GraphQL scope)
 * and live client-side browser preview in the static Web Builder.
 */
export async function fetchOssContributionsViaRest(
  rawUsername: string,
  options: Omit<FetchOssContributionsOptions, 'token'> = {}
): Promise<OssContributionsSummary> {
  const username = normalizeGitHubHandle(rawUsername)
  if (!username || !GITHUB_HANDLE_REGEX.test(username)) {
    throw new Error(`Invalid GitHub username "${rawUsername}"`)
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const apiBaseUrl = (options.apiBaseUrl ?? DEFAULT_API_BASE).replace(/\/+$/, '')
  const sort = options.sort ?? 'stars'
  const maxRepos = Math.max(1, options.maxRepos ?? MAX_FEATURED_REPOS)
  const includeSet = new Set(
    (options.include ?? []).map(e => e.trim().toLowerCase()).filter(Boolean)
  )
  const excludeSet = new Set(
    (options.exclude ?? []).map(e => e.trim().toLowerCase()).filter(Boolean)
  )

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  }

  const query = `author:${username} type:pr is:merged is:public -user:${username}`
  const searchUrl = `${apiBaseUrl}/search/issues?q=${encodeURIComponent(query)}&per_page=100&sort=created&order=desc`
  const searchRes = await fetchImpl(searchUrl, {
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  })

  if (!searchRes.ok) {
    throw new Error(`GitHub Search API responded with HTTP ${searchRes.status}`)
  }

  const parsedSearch = RestSearchResponseSchema.safeParse(await searchRes.json())
  if (!parsedSearch.success) {
    throw new Error('Unexpected GitHub Search API response payload')
  }

  const lowerUser = username.toLowerCase()
  const countsByRepo = new Map<string, { owner: string; name: string; count: number }>()
  let totalMergedPRs = 0

  for (const item of parsedSearch.data.items) {
    const match = /\/repos\/([^/]+)\/([^/]+)$/i.exec(item.repository_url)
    if (!match) continue
    const owner = match[1]!
    const name = match[2]!
    const nameWithOwner = `${owner}/${name}`
    if (owner.toLowerCase() === lowerUser) continue
    if (!isIncludedRepo(nameWithOwner, owner, includeSet)) continue
    if (isExcludedRepo(nameWithOwner, owner, excludeSet)) continue

    totalMergedPRs += 1
    const key = nameWithOwner.toLowerCase()
    const existing = countsByRepo.get(key)
    if (existing) {
      existing.count += 1
    } else {
      countsByRepo.set(key, { owner, name, count: 1 })
    }
  }

  const enrichLimit = Math.min(MAX_REST_ENRICH_CAP, Math.max(MAX_REST_ENRICH_REPOS, maxRepos))
  const candidates = [...countsByRepo.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, enrichLimit)

  const settled = await Promise.allSettled(
    candidates.map(async entry => {
      const repoRes = await fetchImpl(
        `${apiBaseUrl}/repos/${encodeURIComponent(entry.owner)}/${encodeURIComponent(entry.name)}`,
        {
          headers,
          signal: AbortSignal.timeout(timeoutMs),
        }
      )
      if (!repoRes.ok) {
        return {
          nameWithOwner: `${entry.owner}/${entry.name}`,
          owner: entry.owner,
          name: entry.name,
          stars: 0,
          mergedPRs: entry.count,
          ownerAvatarUrl: `https://github.com/${encodeURIComponent(entry.owner)}.png?size=96`,
        } satisfies OssContributedRepo
      }

      const detail = RestRepoDetailSchema.safeParse(await repoRes.json())
      if (!detail.success || detail.data.private) {
        return null
      }

      const lang = detail.data.language ?? undefined
      return {
        nameWithOwner: detail.data.full_name,
        owner: detail.data.owner?.login ?? entry.owner,
        name: detail.data.name,
        stars: detail.data.stargazers_count,
        mergedPRs: entry.count,
        language: lang,
        languageColor: lang ? resolveLanguageColor(lang) : undefined,
        ownerAvatarUrl:
          detail.data.owner?.avatar_url ??
          `https://github.com/${encodeURIComponent(entry.owner)}.png?size=96`,
      } satisfies OssContributedRepo
    })
  )

  const enriched: OssContributedRepo[] = []
  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value) {
      enriched.push(res.value)
    }
  }

  const sorted = sortContributedRepos(enriched, sort)
  return {
    username,
    totalRepos: countsByRepo.size,
    totalMergedPRs,
    repos: sorted.slice(0, maxRepos),
    source: 'rest',
  }
}

/**
 * Fetches external public open-source repositories the user has merged PRs into.
 * Uses GitHub GraphQL API when `token` is provided, falling back to public REST Search API.
 */
export async function fetchOssContributions(
  rawUsername: string,
  options: FetchOssContributionsOptions = {}
): Promise<OssContributionsSummary> {
  const username = normalizeGitHubHandle(rawUsername)
  if (!username || !GITHUB_HANDLE_REGEX.test(username)) {
    throw new Error(`Invalid GitHub username "${rawUsername}"`)
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const apiBaseUrl = (options.apiBaseUrl ?? DEFAULT_API_BASE).replace(/\/+$/, '')
  const sort = options.sort ?? 'stars'
  const maxRepos = Math.max(1, options.maxRepos ?? MAX_FEATURED_REPOS)
  const includeSet = new Set(
    (options.include ?? []).map(e => e.trim().toLowerCase()).filter(Boolean)
  )
  const excludeSet = new Set(
    (options.exclude ?? []).map(e => e.trim().toLowerCase()).filter(Boolean)
  )

  if (options.token && options.token.trim().length > 0) {
    try {
      return await fetchOssViaGraphQL(username, options.token.trim(), {
        includeSet,
        excludeSet,
        sort,
        maxRepos,
        fetchImpl,
        timeoutMs,
        apiBaseUrl,
      })
    } catch {
      // Fall back to REST when token lacks GraphQL scope or endpoint is rate-limited
    }
  }

  return fetchOssContributionsViaRest(username, {
    include: options.include,
    exclude: options.exclude,
    sort,
    maxRepos,
    fetchImpl,
    timeoutMs,
    apiBaseUrl,
  })
}

/**
 * Fetches and base64-inlines repository owner avatars (PNG/JPEG only, never WebP)
 * so generated README SVGs satisfy Guardrails #1 and #2.
 */
export async function inlineOssRepoAvatars(
  summary: OssContributionsSummary,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}
): Promise<OssContributionsSummary> {
  const settled = await Promise.allSettled(
    summary.repos.map(async repo => {
      if (!repo.ownerAvatarUrl) return repo
      const sizedUrl = repo.ownerAvatarUrl.includes('size=')
        ? repo.ownerAvatarUrl
        : `${repo.ownerAvatarUrl}${repo.ownerAvatarUrl.includes('?') ? '&' : '?'}size=96`
      const dataUri = await fetchIconAsDataUri(sizedUrl, options)
      return {
        ...repo,
        ownerAvatarDataUri: dataUri,
      }
    })
  )

  return {
    ...summary,
    repos: summary.repos.map((repo, idx) => {
      const res = settled[idx]
      return res?.status === 'fulfilled' ? res.value : repo
    }),
  }
}
