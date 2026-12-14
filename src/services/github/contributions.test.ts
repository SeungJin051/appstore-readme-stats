import { describe, expect, it } from 'vitest'
import { renderOssContributionsCard } from '@/card/renderOssContributions'
import { generateReadmeMarkdownSnippet, generateWorkflowYaml } from '@/playground/snippets'
import {
  fetchOssContributions,
  fetchOssContributionsViaRest,
  type OssContributionsSummary,
} from './contributions'
import { parseGitHubInput } from './schema'

describe('Open Source Contributions service & renderer', () => {
  it('parses oss_contributions inputs in parseGitHubInput', () => {
    const parsed = parseGitHubInput({
      githubUsername: '@SeungJin051',
      ossContributions: 'true',
      ossTitle: 'OSS Impact',
      ossExclude: 'noisy-org, Foo/Bar',
      ossSort: 'prs',
    })
    expect(parsed.githubUsername).toBe('SeungJin051')
    expect(parsed.ossContributions).toBe(true)
    expect(parsed.ossTitle).toBe('OSS Impact')
    expect(parsed.ossExclude).toEqual(['noisy-org', 'foo/bar'])
    expect(parsed.ossSort).toBe('prs')
  })

  it('aggregates external public merged PRs via GraphQL, excluding self-owned, private, and excluded repos', async () => {
    const mockFetch = (async () =>
      new Response(
        JSON.stringify({
          data: {
            user: {
              login: 'alexkim',
              pullRequests: {
                nodes: [
                  {
                    repository: {
                      nameWithOwner: 'alexkim/my-own-repo',
                      name: 'my-own-repo',
                      stargazerCount: 500,
                      isPrivate: false,
                      owner: { login: 'alexkim', avatarUrl: 'https://github.com/alexkim.png' },
                    },
                  },
                  {
                    repository: {
                      nameWithOwner: 'secret-org/private-app',
                      name: 'private-app',
                      stargazerCount: 9999,
                      isPrivate: true,
                      owner: { login: 'secret-org', avatarUrl: 'https://github.com/secret.png' },
                    },
                  },
                  {
                    repository: {
                      nameWithOwner: 'noisy-org/ignored',
                      name: 'ignored',
                      stargazerCount: 50000,
                      isPrivate: false,
                      owner: { login: 'noisy-org', avatarUrl: 'https://github.com/noisy.png' },
                    },
                  },
                  {
                    repository: {
                      nameWithOwner: 'vercel/next.js',
                      name: 'next.js',
                      stargazerCount: 131000,
                      isPrivate: false,
                      primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
                      owner: { login: 'vercel', avatarUrl: 'https://github.com/vercel.png' },
                    },
                  },
                  {
                    repository: {
                      nameWithOwner: 'vitejs/vite',
                      name: 'vite',
                      stargazerCount: 72000,
                      isPrivate: false,
                      primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
                      owner: { login: 'vitejs', avatarUrl: 'https://github.com/vitejs.png' },
                    },
                  },
                  {
                    repository: {
                      nameWithOwner: 'vitejs/vite',
                      name: 'vite',
                      stargazerCount: 72000,
                      isPrivate: false,
                      primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
                      owner: { login: 'vitejs', avatarUrl: 'https://github.com/vitejs.png' },
                    },
                  },
                ],
              },
            },
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )) as unknown as typeof fetch

    const byStars = await fetchOssContributions('alexkim', {
      token: 'fake-token',
      exclude: ['noisy-org'],
      sort: 'stars',
      fetchImpl: mockFetch,
    })
    expect(byStars.source).toBe('graphql')
    expect(byStars.totalRepos).toBe(2)
    expect(byStars.totalMergedPRs).toBe(3)
    expect(byStars.repos.map(r => r.nameWithOwner)).toEqual(['vercel/next.js', 'vitejs/vite'])
    expect(byStars.repos[1]?.mergedPRs).toBe(2)

    const byPrs = await fetchOssContributions('alexkim', {
      token: 'fake-token',
      exclude: ['noisy-org'],
      sort: 'prs',
      fetchImpl: mockFetch,
    })
    expect(byPrs.repos.map(r => r.nameWithOwner)).toEqual(['vitejs/vite', 'vercel/next.js'])
  })

  it('fetches external merged PRs via unauthenticated REST Search fallback', async () => {
    const mockFetch = (async (input: string | URL) => {
      const url = String(input)
      if (url.includes('/search/issues')) {
        return new Response(
          JSON.stringify({
            total_count: 2,
            items: [
              { repository_url: 'https://api.github.com/repos/facebook/react' },
              { repository_url: 'https://api.github.com/repos/facebook/react' },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }
      return new Response(
        JSON.stringify({
          full_name: 'facebook/react',
          name: 'react',
          private: false,
          stargazers_count: 234000,
          language: 'JavaScript',
          owner: { login: 'facebook', avatar_url: 'https://github.com/facebook.png' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }) as unknown as typeof fetch

    const summary = await fetchOssContributionsViaRest('alexkim', { fetchImpl: mockFetch })
    expect(summary.source).toBe('rest')
    expect(summary.totalRepos).toBe(1)
    expect(summary.totalMergedPRs).toBe(2)
    expect(summary.repos[0]?.nameWithOwner).toBe('facebook/react')
    expect(summary.repos[0]?.stars).toBe(234000)
  })

  it('renders 2x2 Bento grid, 1-2 row layout, and empty state while enforcing SVG guardrails', () => {
    const sampleDataUri =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

    const summary: OssContributionsSummary = {
      username: 'alexkim',
      totalRepos: 12,
      totalMergedPRs: 28,
      source: 'graphql',
      repos: [
        {
          nameWithOwner: 'facebook/react',
          owner: 'facebook',
          name: 'react',
          stars: 234000,
          mergedPRs: 3,
          language: 'JavaScript',
          languageColor: '#f1e05a',
          ownerAvatarUrl: 'https://github.com/facebook.png',
          ownerAvatarDataUri: sampleDataUri,
        },
        {
          nameWithOwner: 'vercel/next.js',
          owner: 'vercel',
          name: 'next.js',
          stars: 131000,
          mergedPRs: 5,
          language: 'TypeScript',
          languageColor: '#3178c6',
          ownerAvatarUrl: 'https://github.com/vercel.png',
        },
        {
          nameWithOwner: 'tailwindlabs/tailwindcss',
          owner: 'tailwindlabs',
          name: 'tailwindcss',
          stars: 86500,
          mergedPRs: 4,
          language: 'Rust',
          languageColor: '#dea584',
        },
        {
          nameWithOwner: 'vitejs/vite',
          owner: 'vitejs',
          name: 'vite',
          stars: 72100,
          mergedPRs: 7,
          language: 'TypeScript',
          languageColor: '#3178c6',
        },
      ],
    }

    // Default README mode blocks external https:// URLs while allowing Base64 PNG
    const svg = renderOssContributionsCard(summary, { theme: 'auto' })
    expect(svg).toContain('width="495" height="195"')
    expect(svg).toContain('12 Repos · 28 PRs')
    expect(svg).toContain('facebook/react')
    expect(svg).toContain('vercel/next.js')
    expect(svg).toContain(sampleDataUri)
    expect(svg).not.toMatch(/<image[^>]+href="https?:\/\//i)
    expect(svg).not.toContain('font-weight="500"')

    // Long repo names in 2x2 grid must truncate cleanly with ellipsis and SVG clipPath
    expect(svg).toContain('oss-tile-clip-0')
    expect(svg).toContain('…')
    expect(svg).not.toContain('tailwindlabs/tailwindcss')

    // 1-2 repos uses sleek full-width row layout with row clipPath
    const twoRepoSvg = renderOssContributionsCard(
      { ...summary, totalRepos: 2, totalMergedPRs: 8, repos: summary.repos.slice(0, 2) },
      { theme: 'github-dark' }
    )
    expect(twoRepoSvg).toContain('facebook/react')
    expect(twoRepoSvg).toContain('JavaScript')
    expect(twoRepoSvg).toContain('oss-row-clip-0')

    // Empty state renders valid XML
    const emptySvg = renderOssContributionsCard(
      { username: 'newdev', totalRepos: 0, totalMergedPRs: 0, repos: [], source: 'graphql' },
      { theme: 'apple-light' }
    )
    expect(emptySvg).toContain('No public external PRs yet')
  })

  it('filters OSS contributions using oss_include allowlist in parseGitHubInput, fetcher, and YAML', async () => {
    const parsed = parseGitHubInput({
      githubUsername: 'octocat',
      ossContributions: 'true',
      ossInclude: 'Facebook/React, vercel/next.js',
    })
    expect(parsed.ossInclude).toEqual(['facebook/react', 'vercel/next.js'])

    const mockFetch = (async () =>
      new Response(
        JSON.stringify({
          data: {
            user: {
              login: 'alexkim',
              pullRequests: {
                nodes: [
                  {
                    repository: {
                      nameWithOwner: 'vercel/next.js',
                      name: 'next.js',
                      stargazerCount: 131000,
                      isPrivate: false,
                      owner: { login: 'vercel', avatarUrl: 'https://github.com/vercel.png' },
                    },
                  },
                  {
                    repository: {
                      nameWithOwner: 'vitejs/vite',
                      name: 'vite',
                      stargazerCount: 72000,
                      isPrivate: false,
                      owner: { login: 'vitejs', avatarUrl: 'https://github.com/vitejs.png' },
                    },
                  },
                ],
              },
            },
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )) as unknown as typeof fetch

    const filtered = await fetchOssContributions('alexkim', {
      token: 'fake-token',
      include: ['vitejs/vite'],
      fetchImpl: mockFetch,
    })
    expect(filtered.totalRepos).toBe(1)
    expect(filtered.totalMergedPRs).toBe(1)
    expect(filtered.repos.map(r => r.nameWithOwner)).toEqual(['vitejs/vite'])
  })

  it('emits oss_contributions YAML (including oss_include) and oss-{theme}.svg README snippet cleanly', () => {
    const yaml = generateWorkflowYaml({
      githubUsername: 'octocat',
      includeStoreCards: false,
      includeGitHubStats: false,
      includeOssContributions: true,
      ossSort: 'prs',
      ossInclude: 'facebook/react, vercel/next.js',
      ossExclude: 'noisy-org',
      apps: [],
      countries: ['us'],
      themes: ['auto'],
      hide: [],
      targetBranch: 'appstore-stats',
    })
    expect(yaml).toContain("github_username: 'octocat'")
    expect(yaml).toContain("oss_contributions: 'true'")
    expect(yaml).toContain("oss_sort: 'prs'")
    expect(yaml).toContain("oss_include: 'facebook/react, vercel/next.js'")
    expect(yaml).toContain("oss_exclude: 'noisy-org'")

    const md = generateReadmeMarkdownSnippet(
      {
        githubUsername: 'octocat',
        includeStoreCards: false,
        includeOssContributions: true,
        apps: [],
        countries: ['us'],
        themes: ['auto'],
        hide: [],
        targetBranch: 'appstore-stats',
      },
      'auto'
    )
    expect(md).toContain('/oss-auto.svg')
  })
})
