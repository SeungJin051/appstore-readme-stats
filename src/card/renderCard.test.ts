import { XMLValidator } from 'fast-xml-parser'
import { describe, expect, it } from 'vitest'
import type { AggregatedApp, PortfolioSummary } from '@/services/itunes/aggregator'
import { THEME_NAMES } from '@/themes'
import { renderCard } from './renderCard'
import { renderErrorCard } from './renderErrorCard'

const SAMPLE_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

function makeApp(overrides: Partial<AggregatedApp> = {}): AggregatedApp {
  return {
    trackId: 1001,
    trackName: 'FocusFlow',
    artistName: 'Genie Studio',
    primaryGenreName: 'Productivity',
    artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/100x100bb.png',
    iconDataUri: SAMPLE_PNG_DATA_URI,
    version: '2.4.1',
    minimumOsVersion: '16.0',
    releaseDate: '2023-05-10T07:00:00Z',
    releaseYear: 2023,
    currentVersionReleaseDate: '2026-01-12T07:00:00Z',
    weightedRating: 4.8,
    totalRatings: 1240,
    platforms: ['iPhone', 'iPad'],
    countriesFound: ['kr', 'us'],
    ...overrides,
  }
}

function makeSummary(
  apps: AggregatedApp[],
  overrides: Partial<PortfolioSummary> = {}
): PortfolioSummary {
  const totalRatings = apps.reduce((sum, a) => sum + a.totalRatings, 0)
  const weightedSum = apps.reduce((sum, a) => sum + a.weightedRating * a.totalRatings, 0)
  return {
    developerName: 'Genie Studio',
    totalApps: apps.length,
    weightedRating: totalRatings > 0 ? Math.round((weightedSum / totalRatings) * 10) / 10 : 0,
    totalRatings,
    topGenre: apps[0]?.primaryGenreName ?? 'Productivity',
    platforms: ['iPhone', 'iPad'],
    sinceYear: 2022,
    countriesQueried: ['kr', 'us'],
    apps,
    ...overrides,
  }
}

function assertValidSvg(svg: string): void {
  expect(svg.startsWith('<svg ')).toBe(true)
  expect(svg.endsWith('</svg>')).toBe(true)
  expect(svg).toContain('viewBox="0 0 495 195"')
  expect(XMLValidator.validate(svg)).toBe(true)
  expect(svg).not.toContain('image/webp')
}

describe('renderCard (adaptive 495x195 SVG engine)', () => {
  it('renders valid Mode A Spotlight SVG for 1 app across all 4 themes', () => {
    const summary = makeSummary([makeApp()])
    for (const theme of THEME_NAMES) {
      const svg = renderCard(summary, { theme })
      assertValidSvg(svg)
      expect(svg).toContain('Shipped on App Store')
      expect(svg).toContain('FocusFlow')
      expect(svg).toContain('4.8')
      expect(svg).toContain('1.2K ratings')
      expect(svg).toContain(SAMPLE_PNG_DATA_URI)
    }
  })

  it('applies Cold-Start Defense for 1 app with < 5 reviews (never shows 0.0 or 평가 부족)', () => {
    const app = makeApp({ weightedRating: 0, totalRatings: 2, releaseYear: 2025 })
    const summary = makeSummary([app], { sinceYear: 2025 })

    const svg = renderCard(summary)
    assertValidSvg(svg)
    expect(svg).not.toContain('0.0')
    expect(svg).not.toContain('평가 부족')
    expect(svg).not.toContain('Not enough ratings')
    expect(svg).toContain('SHIPPING SINCE')
    expect(svg).toContain('2025')
  })

  it('renders valid Mode A 2-app bento grid with mixed rating and cold-start tiles', () => {
    const summary = makeSummary([
      makeApp({ trackId: 1, trackName: 'RatedApp', totalRatings: 320, weightedRating: 4.9 }),
      makeApp({
        trackId: 2,
        trackName: 'NewApp',
        totalRatings: 2,
        weightedRating: 0,
        minimumOsVersion: '17.0',
      }),
    ])

    const svg = renderCard(summary, { theme: 'github-dark' })
    assertValidSvg(svg)
    expect(svg).toContain('RatedApp')
    expect(svg).toContain('4.9 (320)')
    expect(svg).toContain('NewApp')
    expect(svg).toContain('iOS 17.0+')
    expect(svg).not.toContain('0.0')
  })

  it('renders valid Mode B Portfolio Dock for 8 apps with max 6 icons and +2 more badge', () => {
    const apps = Array.from({ length: 8 }, (_, idx) =>
      makeApp({
        trackId: 2000 + idx,
        trackName: `App ${idx + 1}`,
        totalRatings: 200,
        weightedRating: 4.7,
      })
    )
    const summary = makeSummary(apps)

    const svg = renderCard(summary, { theme: 'apple-dark' })
    assertValidSvg(svg)
    expect(svg).toContain('Shipped Apps')
    expect(svg).toContain('Avg Rating')
    expect(svg).toContain('Total Ratings')
    expect(svg).toContain('Top Genre')
    expect(svg).toContain('+2 more')
    expect(svg).toContain('Since 2022')
    // Must render at most 6 <image> elements in the dock
    const imageMatches = svg.match(/<image /g) ?? []
    expect(imageMatches).toHaveLength(6)
  })

  it('switches Portfolio Dock to engineering stats in Cold-Start mode', () => {
    const apps = [
      makeApp({ trackId: 1, totalRatings: 1, weightedRating: 5.0 }),
      makeApp({ trackId: 2, totalRatings: 1, weightedRating: 5.0 }),
      makeApp({ trackId: 3, totalRatings: 0, weightedRating: 0 }),
    ]
    const summary = makeSummary(apps)

    const svg = renderCard(summary)
    assertValidSvg(svg)
    expect(svg).toContain('Platforms')
    expect(svg).not.toContain('Avg Rating')
    expect(svg).not.toContain('Total Ratings')
  })

  it('enforces Guardrails #1, #2, #3: blocks external URLs, blocks WebP, and XML-escapes special chars', () => {
    const dangerousApp = makeApp({
      trackName: `Notes & <Tasks> "Pro" 'KR'`,
      artistName: `A&B <Labs>`,
      primaryGenreName: `Photo & Video`,
      artworkUrl100: 'https://is1-ssl.mzstatic.com/external-blocked.png',
      // Attempt to pass WebP data URI — must be rejected and replaced with initial fallback
      iconDataUri: 'data:image/webp;base64,UklGRh4AAABXRUJQ',
    })
    const summary = makeSummary([dangerousApp], { developerName: `A&B <Labs>` })

    const svg = renderCard(summary, { title: `Genie & <Friends>` })
    assertValidSvg(svg)
    // Guardrail #1: External image URL must NEVER be embedded in default README mode
    expect(svg).not.toContain('https://is1-ssl.mzstatic.com/external-blocked.png')
    // Guardrail #2: WebP must NEVER appear
    expect(svg).not.toContain('image/webp')
    // Guardrail #3: Escaped entities present and valid XML
    expect(svg).toContain('&amp;')
    expect(svg).toContain('&lt;')
    expect(svg).toContain('fallback-grad-')
  })

  it('renders valid fallback error card for empty results and explicit error calls', () => {
    const emptySummary = makeSummary([], { totalApps: 0, apps: [] })
    const emptySvg = renderCard(emptySummary)
    assertValidSvg(emptySvg)
    expect(emptySvg).toContain('No App Store Apps Found')

    const errSvg = renderErrorCard({
      message: 'Failed fetching <iTunes> & API',
      theme: 'github-dark',
    })
    assertValidSvg(errSvg)
    expect(errSvg).toContain('&lt;iTunes&gt; &amp; API')
  })
})
