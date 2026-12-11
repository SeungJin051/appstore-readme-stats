import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseActionConfig } from '@/action/config'
import { runCardGeneration } from '@/action/runner'
import { generateReadmeMarkdownSnippet, generateWorkflowYaml } from '@/playground/snippets'
import { fetchGitHubStats } from './fetcher'
import { parseGitHubInput } from './schema'

describe('GitHub Stats service & All-Developer Bento Kit pipeline', () => {
  it('validates and normalizes GitHub input handles and hide options', () => {
    const parsed = parseGitHubInput({
      githubUsername: 'https://github.com/SeungJin051/',
      githubIncludePrivate: 'true',
      githubTitle: 'My GitHub',
      githubHide: 'issues, PRs',
    })
    expect(parsed.githubUsername).toBe('SeungJin051')
    expect(parsed.githubIncludePrivate).toBe(true)
    expect(parsed.githubHide).toEqual(['issues', 'prs'])
  })

  it('fetches GitHub stats via GraphQL when token is provided', async () => {
    const mockFetch: typeof fetch = async input => {
      const url = String(input)
      expect(url).toContain('/graphql')
      return new Response(
        JSON.stringify({
          data: {
            user: {
              login: 'octocat',
              name: 'The Octocat',
              avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4',
              createdAt: '2011-01-25T18:44:36Z',
              followers: { totalCount: 999 },
              contributionsCollection: {
                totalCommitContributions: 420,
                totalPullRequestContributions: 35,
                totalIssueContributions: 12,
                restrictedContributionsCount: 80,
                contributionCalendar: { totalContributions: 547 },
              },
              pullRequests: { totalCount: 95 },
              issues: { totalCount: 40 },
              repositories: {
                totalCount: 18,
                nodes: [
                  {
                    stargazerCount: 300,
                    languages: {
                      edges: [
                        { size: 7000, node: { name: 'TypeScript', color: '#3178c6' } },
                        { size: 3000, node: { name: 'Swift', color: '#f05138' } },
                      ],
                    },
                  },
                  {
                    stargazerCount: 150,
                    languages: {
                      edges: [{ size: 2000, node: { name: 'Swift', color: '#f05138' } }],
                    },
                  },
                ],
              },
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const stats = await fetchGitHubStats('octocat', {
      token: 'ghs_test_token',
      includePrivate: true,
      fetchImpl: mockFetch,
    })

    expect(stats.source).toBe('graphql')
    expect(stats.totalStars).toBe(450)
    expect(stats.totalCommits).toBe(500)
    expect(stats.totalPRs).toBe(95)
    expect(stats.sinceYear).toBe(2011)
    expect(stats.topLanguages[0]).toEqual({ name: 'TypeScript', color: '#3178c6', percentage: 58 })
    expect(stats.topLanguages[1]).toEqual({ name: 'Swift', color: '#f05138', percentage: 42 })
  })

  it('falls back cleanly to public REST API when no token is provided', async () => {
    const mockFetch: typeof fetch = async input => {
      const url = String(input)
      if (url.endsWith('/users/octocat')) {
        return new Response(
          JSON.stringify({
            login: 'octocat',
            name: 'The Octocat',
            public_repos: 12,
            followers: 500,
            created_at: '2015-03-10T00:00:00Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      return new Response(
        JSON.stringify([
          { fork: false, stargazers_count: 100, language: 'TypeScript' },
          { fork: false, stargazers_count: 25, language: 'Go' },
          { fork: true, stargazers_count: 9999, language: 'Ruby' },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const stats = await fetchGitHubStats('octocat', { fetchImpl: mockFetch })
    expect(stats.source).toBe('rest')
    expect(stats.totalStars).toBe(125)
    expect(stats.publicRepos).toBe(12)
    expect(stats.followers).toBe(500)
    expect(stats.topLanguages.map(l => l.name)).toEqual(['TypeScript', 'Go'])
  })

  it('generates header, github, and stack SVGs via runCardGeneration without App Store inputs', async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'apple-bento-kit-'))
    try {
      const config = parseActionConfig(
        {
          INPUT_PROFILE_NAME: 'Alex Kim',
          INPUT_PROFILE_ROLE: 'Full-Stack Engineer',
          INPUT_PROFILE_BIO: 'Building zero-server dev tools.',
          INPUT_PROFILE_STATUS: 'Open to work',
          INPUT_GITHUB_USERNAME: 'alexkim',
          INPUT_TECH_STACK: 'Frontend: TypeScript, React | Backend: Go, PostgreSQL',
          INPUT_THEMES: 'auto',
          INPUT_OUTPUT_DIR: tmpDir,
          INPUT_TARGET_BRANCH: '',
        },
        { allowOutsideCwd: true }
      )

      const mockFetch: typeof fetch = async input => {
        const url = String(input)
        if (url.endsWith('/users/alexkim')) {
          return new Response(
            JSON.stringify({
              login: 'alexkim',
              name: 'Alex Kim',
              public_repos: 24,
              followers: 80,
              created_at: '2021-06-01T00:00:00Z',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        }
        return new Response(
          JSON.stringify([{ fork: false, stargazers_count: 42, language: 'TypeScript' }]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }

      const result = await runCardGeneration(config, {
        fetchImpl: mockFetch,
        logger: { info: () => undefined, warn: () => undefined, error: () => undefined },
      })

      expect(result.generatedCards).toEqual(['github', 'header', 'stack'])
      expect(existsSync(path.join(tmpDir, 'header-auto.svg'))).toBe(true)
      expect(existsSync(path.join(tmpDir, 'github-auto.svg'))).toBe(true)
      expect(existsSync(path.join(tmpDir, 'stack-auto.svg'))).toBe(true)

      const headerSvg = readFileSync(path.join(tmpDir, 'header-auto.svg'), 'utf8')
      expect(headerSvg).toContain('Alex Kim')
      expect(headerSvg).toContain('Open to work')
    } finally {
      rmSync(tmpDir, { recursive: true, force: true })
    }
  })

  it('generates Bento YAML and README Markdown snippets for all-developer kit', () => {
    const opts = {
      githubUsername: 'alexkim',
      includeStoreCards: false,
      includeHeader: true,
      profileName: 'Alex Kim',
      profileRole: 'Backend Engineer',
      includeGitHubStats: true,
      includeTechStack: true,
      techStack: 'Go, Rust, Docker',
      apps: [],
      countries: ['us'],
      themes: ['auto' as const],
      hide: [],
      targetBranch: 'appstore-stats',
    }
    const yaml = generateWorkflowYaml(opts)
    expect(yaml).toContain("profile_name: 'Alex Kim'")
    expect(yaml).toContain("github_username: 'alexkim'")
    expect(yaml).toContain("tech_stack: 'Go, Rust, Docker'")
    expect(yaml).not.toContain('artist_id:')

    const md = generateReadmeMarkdownSnippet(opts, 'auto')
    expect(md).toContain('header-auto.svg')
    expect(md).toContain('github-auto.svg')
    expect(md).toContain('stack-auto.svg')
    expect(md).not.toContain('appstore-auto.svg')
  })
})
