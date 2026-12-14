import { XMLValidator } from 'fast-xml-parser'
import { describe, expect, it } from 'vitest'
import type { GitHubStatsSummary } from '@/services/github/fetcher'
import { buildTechStackData } from '@/services/profile/schema'
import { THEME_NAMES } from '@/themes'
import { renderGitHubStatsCard } from './renderGitHubStats'
import { renderProfileHeaderCard } from './renderProfileHeader'
import { renderTechStackCard } from './renderTechStack'

const SAMPLE_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

function assertValidKitSvg(
  svg: string,
  expectedViewBox: string,
  options: { allowGlassGradient?: boolean } = {}
): void {
  expect(svg.startsWith('<svg ')).toBe(true)
  expect(svg.endsWith('</svg>')).toBe(true)
  expect(svg).toContain(`viewBox="${expectedViewBox}"`)
  expect(XMLValidator.validate(svg)).toBe(true)
  // eslint-disable-next-line no-control-regex
  expect(svg).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/)
  expect(svg).not.toContain(']]>')
  expect(svg).not.toContain('image/webp')
  if (!options.allowGlassGradient) {
    expect(svg).not.toContain('<linearGradient')
  }
  expect(svg).not.toContain('font-weight="500"')
  expect(svg).not.toMatch(/<g[^>]*filter="url\(#product-shadow\)"[^>]*><image/)
}

const SAMPLE_GH_STATS: GitHubStatsSummary = {
  username: 'seungjin051',
  name: 'SeungJin',
  totalStars: 1280,
  totalCommits: 942,
  totalPRs: 168,
  totalIssues: 44,
  totalContributions: 1154,
  publicRepos: 38,
  followers: 245,
  sinceYear: 2020,
  topLanguages: [
    { name: 'TypeScript', color: '#3178c6', percentage: 46 },
    { name: 'Swift', color: '#f05138', percentage: 30 },
    { name: 'Kotlin', color: '#a97bff', percentage: 16 },
    { name: 'Go', color: '#00add8', percentage: 8 },
  ],
  source: 'graphql',
}

describe('Apple Bento Kit SVG renderers', () => {
  it('renders clean 868x136 Apple Editorial Profile Header across all themes (no status dot pill)', () => {
    for (const theme of THEME_NAMES) {
      const svg = renderProfileHeaderCard(
        {
          name: 'Alex & "Kim" <Dev>',
          role: 'iOS & Full-Stack Engineer',
          bio: "iOS apps & 'open-source' tools.",
          status: 'Seoul, KR',
          handle: 'alexkim',
          avatarDataUri: SAMPLE_PNG_DATA_URI,
        },
        { theme, showAvatar: true, allowExternalIcons: false }
      )
      assertValidKitSvg(svg, '0 0 868 136')
      expect(svg).toContain('Alex &amp; &quot;Kim&quot; &lt;Dev&gt;')
      expect(svg).toContain('Seoul, KR')
      expect(svg).not.toContain('@alexkim')
      expect(svg).toContain(SAMPLE_PNG_DATA_URI)
      expect(svg).not.toContain('#34c759')
      expect(svg).not.toContain('https://')
    }
  })

  it('blocks external avatar URLs on Profile Header when allowExternalIcons is false', () => {
    const svg = renderProfileHeaderCard(
      {
        name: 'Alex Kim',
        avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
      },
      { theme: 'auto', showAvatar: true, allowExternalIcons: false }
    )
    assertValidKitSvg(svg, '0 0 868 136')
    expect(svg).not.toContain('https://avatars.githubusercontent.com')
  })

  it('renders valid 495x195 GitHub Stats card across all themes (GraphQL & REST modes)', () => {
    for (const theme of THEME_NAMES) {
      const svg = renderGitHubStatsCard(SAMPLE_GH_STATS, { theme })
      assertValidKitSvg(svg, '0 0 495 195')
      expect(svg).toContain('>Activity<')
      expect(svg).toContain('>GitHub<')
      expect(svg).toContain('>Since 2020<')
      expect(svg).not.toContain('SeungJin')
      expect(svg).not.toContain('@seungjin051')
      expect(svg).toContain('1.3K')
      expect(svg).toContain('TypeScript 46%')
      expect(svg).toContain('Swift 30%')
    }

    const restSvg = renderGitHubStatsCard(
      {
        ...SAMPLE_GH_STATS,
        totalCommits: undefined,
        totalPRs: undefined,
        totalIssues: undefined,
        source: 'rest',
      },
      { theme: 'github-dark', hide: ['languages'] }
    )
    assertValidKitSvg(restSvg, '0 0 495 195')
    expect(restSvg).toContain('Followers')
    expect(restSvg).not.toContain('TypeScript 46%')
  })

  it('renders brand-colored Liquid Glass Tech Stack badges with inline vector stack logos (grouped & flat)', () => {
    const grouped = buildTechStackData({
      techStack:
        'Mobile: Swift, SwiftUI, Kotlin, Flutter | Web: TypeScript, React, Next.js | Cloud: Docker, AWS',
      stackTitle: 'Tech Specs & Tools',
    })
    expect(grouped).toBeDefined()
    for (const theme of THEME_NAMES) {
      const svg = renderTechStackCard(grouped!, { theme })
      assertValidKitSvg(svg, '0 0 495 195', { allowGlassGradient: true })
      expect(svg).toContain('Tech Specs &amp; Tools')
      expect(svg).toContain('as-glass-tint')
      expect(svg).toContain('as-glass-specular')
      expect(svg).toContain('SwiftUI')
      // Real brand colors present (Swift orange-red / TypeScript blue)
      expect(svg).toMatch(/#F05138|#FF694F/)
      expect(svg).toMatch(/#3178C6|#5CA4F6/)
    }

    const flat = buildTechStackData({
      techStack: 'TypeScript, React, Node.js, PostgreSQL, Redis, Docker, Go, Rust',
    })
    expect(flat).toBeDefined()
    const flatSvg = renderTechStackCard(flat!, { theme: 'auto' })
    assertValidKitSvg(flatSvg, '0 0 495 195', { allowGlassGradient: true })
    expect(flatSvg).toContain('8 Technologies')
    expect(flatSvg).toContain('PostgreSQL')
  })
})
