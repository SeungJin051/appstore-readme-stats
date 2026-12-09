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
  // Strict XML 1.0 well-formedness: no illegal controls, unpaired surrogates, or CDATA close sequences
  // eslint-disable-next-line no-control-regex
  expect(svg).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/)
  expect(svg).not.toContain(']]>')
  expect(svg).not.toContain('image/webp')
  // Apple design rule: zero decorative gradients and zero weight 500
  expect(svg).not.toContain('<linearGradient')
  expect(svg).not.toContain('font-weight="500"')
  // Safari/WebKit Retina guardrail: never wrap <image> inside an SVG <filter> group
  expect(svg).not.toMatch(/<g[^>]*filter="url\(#product-shadow\)"[^>]*><image/)
}

describe('renderCard (adaptive 495x195 Apple SVG engine)', () => {
  it('renders valid Mode A Spotlight SVG across all themes including responsive auto CSS', () => {
    const summary = makeSummary([makeApp()])
    for (const theme of THEME_NAMES) {
      const svg = renderCard(summary, { theme })
      assertValidSvg(svg)
      expect(svg).toContain('App Store')
      expect(svg).toContain('FocusFlow')
      expect(svg).toContain('4.8')
      expect(svg).toContain('1.2K Ratings')
      expect(svg).toContain(SAMPLE_PNG_DATA_URI)
      if (theme === 'auto') {
        expect(svg).toContain('@media (prefers-color-scheme:dark)')
        expect(svg).toContain('#0D1117')
      } else if (theme === 'transparent') {
        expect(svg).toContain('@media (prefers-color-scheme:dark)')
        expect(svg).toContain('.as-shell{fill:none')
        expect(svg).toContain('.as-title{fill:#ffffff}')
        expect(svg).toContain('.as-accent{fill:#2997ff}')
      } else {
        expect(svg).not.toContain('<style>')
      }
    }

    const forcedDarkTransparent = renderCard(summary, {
      theme: 'transparent',
      colorScheme: 'dark',
    })
    assertValidSvg(forcedDarkTransparent)
    expect(forcedDarkTransparent).toContain('fill="none"')
    expect(forcedDarkTransparent).toContain('fill="#ffffff"')
    expect(forcedDarkTransparent).not.toContain('<style>')
  })

  it('applies Cold-Start Defense for < 3 reviews and displays ratings starting at 3 reviews', () => {
    const coldApp = makeApp({ weightedRating: 5.0, totalRatings: 2, releaseYear: 2025 })
    const coldSummary = makeSummary([coldApp], { sinceYear: 2025 })

    const coldSvg = renderCard(coldSummary)
    assertValidSvg(coldSvg)
    expect(coldSvg).not.toMatch(/>0\.0\b/)
    expect(coldSvg).not.toContain('2 Ratings')
    expect(coldSvg).not.toContain('평가 부족')
    expect(coldSvg).not.toContain('Not enough ratings')
    expect(coldSvg).toContain('Shipping Since')
    expect(coldSvg).toContain('2025')

    const ratedApp = makeApp({ weightedRating: 4.9, totalRatings: 3, releaseYear: 2025 })
    const ratedSummary = makeSummary([ratedApp], { sinceYear: 2025 })

    const ratedSvg = renderCard(ratedSummary)
    assertValidSvg(ratedSvg)
    expect(ratedSvg).toContain('3 Ratings')
    expect(ratedSvg).toContain('4.9')
    expect(ratedSvg).not.toContain('Shipping Since')
  })

  it('renders valid Mode A 2-app split with mixed rating, Release caption, and macOS/visionOS labels', () => {
    const summary = makeSummary([
      makeApp({ trackId: 1, trackName: 'RatedApp', totalRatings: 320, weightedRating: 4.9 }),
      makeApp({
        trackId: 2,
        trackName: 'MacTool',
        totalRatings: 2,
        weightedRating: 0,
        minimumOsVersion: '14.0',
        platforms: ['Mac'],
      }),
    ])

    const svg = renderCard(summary, { theme: 'github-dark' })
    assertValidSvg(svg)
    expect(svg).toContain('RatedApp')
    expect(svg).toContain('320 ratings')
    expect(svg).toContain('4.9')
    expect(svg).toContain('MacTool')
    expect(svg).toContain('Compatibility')
    expect(svg).toContain('macOS 14.0+')
    expect(svg).not.toMatch(/>0\.0\b/)

    const noMinOsSummary = makeSummary([
      makeApp({ trackId: 1, trackName: 'RatedApp', totalRatings: 320, weightedRating: 4.9 }),
      makeApp({
        trackId: 2,
        trackName: 'FreshApp',
        totalRatings: 1,
        weightedRating: 0,
        minimumOsVersion: undefined,
        releaseYear: 2025,
      }),
    ])
    const noMinOsSvg = renderCard(noMinOsSummary, { theme: 'apple-light' })
    assertValidSvg(noMinOsSvg)
    expect(noMinOsSvg).toContain('Release')
    expect(noMinOsSvg).toContain('Since 2025')
  })

  it('renders valid Mode B Portfolio Dock for 8 apps with max 6 icons and +2 squircle counter', () => {
    const apps = Array.from({ length: 8 }, (_, idx) =>
      makeApp({
        trackId: 2000 + idx,
        trackName: `App ${idx + 1}`,
        totalRatings: 200,
        weightedRating: 4.7,
      })
    )
    const summary = makeSummary(apps)

    const svg = renderCard(summary, { theme: 'apple-dark', title: 'Custom Showcase' })
    assertValidSvg(svg)
    expect(svg).toContain('aria-label="Custom Showcase')
    expect(svg).toContain('Shipped Apps')
    expect(svg).toContain('Avg Rating')
    expect(svg).toContain('Total Ratings')
    expect(svg).toContain('Category')
    expect(svg).toContain('+2')
    expect(svg).toContain('Since 2022')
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

  it('enforces Guardrails #1, #2, #3: blocks external/unsafe URLs, WebP, surrogates, and XML-escapes special chars', () => {
    const dangerousApp = makeApp({
      trackName: `Notes & <Tasks> "Pro" 'KR'\uD800`,
      artistName: `A&B <Labs>`,
      primaryGenreName: `Photo & Video`,
      artworkUrl100: 'javascript:alert(1)',
      iconDataUri: 'data:image/webp;base64,UklGRh4AAABXRUJQ',
    })
    const summary = makeSummary([dangerousApp], { developerName: `A&B <Labs>` })

    const svg = renderCard(summary, { title: `Genie & <Friends>`, allowExternalIcons: true })
    assertValidSvg(svg)
    expect(svg).not.toContain('javascript:')
    expect(svg).not.toContain('image/webp')
    expect(svg).toContain('&amp;')
    expect(svg).toContain('&lt;')
  })

  it('renders valid fallback error card with colorScheme support for empty results and explicit errors', () => {
    const emptySummary = makeSummary([], { totalApps: 0, apps: [] })
    const emptySvg = renderCard(emptySummary, { theme: 'auto', colorScheme: 'dark' })
    assertValidSvg(emptySvg)
    expect(emptySvg).toContain('No App Store Apps Found')
    expect(emptySvg).toContain('#0D1117')
    expect(emptySvg).not.toContain('<style>')

    const errSvg = renderErrorCard({
      message: 'Failed fetching <iTunes> & API',
      theme: 'github-dark',
    })
    assertValidSvg(errSvg)
    expect(errSvg).toContain('&lt;iTunes&gt; &amp; API')
  })

  it('renders Google Play Single, Split, Dock, and empty cards symmetrically by default and shows Downloads only when showDownloads is true', () => {
    const playSingle = makeApp({
      store: 'playstore',
      trackId: 'com.anthropic.claude',
      trackName: 'Claude by Anthropic',
      artistName: 'Anthropic PBC',
      version: '',
      minimumOsVersion: '8.0',
      installsText: '50M+',
      minInstalls: 50_000_000,
      platforms: ['Android'],
      countriesFound: ['us'],
    })
    const singleSummary = makeSummary([playSingle], {
      store: 'playstore',
      developerName: 'Anthropic PBC',
      totalInstalls: 50_000_000,
      platforms: ['Android'],
      countriesQueried: ['us'],
    })

    // Default (showDownloads: false): 100% symmetrical with App Store, hides Downloads, handles empty version cleanly
    const defaultSingleSvg = renderCard(singleSummary)
    assertValidSvg(defaultSingleSvg)
    expect(defaultSingleSvg).toContain('Google Play')
    expect(defaultSingleSvg).toContain('Compatibility')
    expect(defaultSingleSvg).toContain('Android 8.0+')
    expect(defaultSingleSvg).not.toContain('Downloads')
    expect(defaultSingleSvg).not.toContain('50M+')
    expect(defaultSingleSvg).not.toContain('>v<')

    // Opt-in (showDownloads: true): reveals Downloads column
    const downloadsSingleSvg = renderCard(singleSummary, { showDownloads: true })
    assertValidSvg(downloadsSingleSvg)
    expect(downloadsSingleSvg).toContain('Downloads')
    expect(downloadsSingleSvg).toContain('50M+')

    // Portfolio Dock: default shows Category (symmetrical), opt-in shows Downloads
    const dockApps = Array.from({ length: 4 }, (_, idx) =>
      makeApp({
        store: 'playstore',
        trackId: `com.maker.app${idx + 1}`,
        trackName: `Droid ${idx + 1}`,
        installsText: '1M+',
        minInstalls: 1_000_000,
        platforms: ['Android'],
      })
    )
    const dockSummary = makeSummary(dockApps, {
      store: 'playstore',
      totalInstalls: 4_000_000,
      platforms: ['Android'],
      countriesQueried: ['kr'],
    })

    const defaultDockSvg = renderCard(dockSummary)
    assertValidSvg(defaultDockSvg)
    expect(defaultDockSvg).toContain('Google Play')
    expect(defaultDockSvg).toContain('Category')
    expect(defaultDockSvg).toContain('Android')
    expect(defaultDockSvg).not.toContain('Downloads')

    const downloadsDockSvg = renderCard(dockSummary, { showDownloads: true })
    assertValidSvg(downloadsDockSvg)
    expect(downloadsDockSvg).toContain('Downloads')
    expect(downloadsDockSvg).toContain('4M+')

    // Empty Play Store fallback card
    const emptyPlaySvg = renderCard(makeSummary([], { store: 'playstore', totalApps: 0, apps: [] }))
    assertValidSvg(emptyPlaySvg)
    expect(emptyPlaySvg).toContain('Google Play')
    expect(emptyPlaySvg).toContain('No Google Play Apps Found')
  })

  it('renders Unified Cross-Platform Single App comparison sheet, Two-App Split, Portfolio Dock, and empty fallback', () => {
    // 1. Unified Single App (rated on both stores)
    const unifiedSingleApp = makeApp({
      store: 'unified',
      trackId: 'unified:6473753684:com.anthropic.claude',
      trackName: 'Claude by Anthropic',
      artistName: 'Anthropic',
      primaryGenreName: 'Productivity',
      weightedRating: 4.8,
      totalRatings: 1_550_000,
      platforms: ['iPhone', 'iPad', 'Android'],
      storeMetrics: {
        appStore: {
          rating: 4.9,
          ratings: 750_000,
          version: '1.26.0',
          minimumOsVersion: '17.0',
        },
        playStore: {
          rating: 4.7,
          ratings: 800_000,
          version: '1.26.0',
          minimumOsVersion: '8.0',
          installsText: '50M+',
        },
      },
    })
    const singleUnifiedSummary = makeSummary([unifiedSingleApp], {
      store: 'unified',
      developerName: 'Anthropic',
      platforms: ['iPhone', 'iPad', 'Android'],
      storeCounts: { appStore: 1, playStore: 1, matched: 1 },
    })

    const singleSvg = renderCard(singleUnifiedSummary, { theme: 'play-light', showDownloads: true })
    assertValidSvg(singleSvg)
    expect(singleSvg).toContain('App Store · Google Play')
    expect(singleSvg).toContain('iOS · Android')
    expect(singleSvg).toContain('4.9')
    expect(singleSvg).toContain('750K Ratings')
    expect(singleSvg).toContain('4.7')
    expect(singleSvg).toContain('800K Ratings')
    expect(singleSvg).toContain('Category')
    // Unified cards stay 100% symmetrical: never show Play-only Downloads even if showDownloads is true
    expect(singleSvg).not.toContain('Downloads')
    expect(singleSvg).not.toContain('50M+')

    // 1b. Unified Single App Cold-Start on one store (Google Play has < 3 ratings)
    const coldPlaySingle = makeApp({
      ...unifiedSingleApp,
      storeMetrics: {
        appStore: {
          rating: 4.9,
          ratings: 500,
          version: '2.0.0',
          minimumOsVersion: '17.0',
        },
        playStore: {
          rating: 0,
          ratings: 1,
          version: '2.0.0',
          minimumOsVersion: '10.0',
        },
      },
    })
    const coldSingleSvg = renderCard(
      makeSummary([coldPlaySingle], {
        store: 'unified',
        platforms: ['iPhone', 'Android'],
      }),
      { theme: 'play-dark' }
    )
    assertValidSvg(coldSingleSvg)
    expect(coldSingleSvg).toContain('4.9')
    expect(coldSingleSvg).toContain('Android 10.0+')
    expect(coldSingleSvg).toContain('Latest v2.0.0')

    // 2. Unified Two-App Split
    const unifiedSplitSummary = makeSummary(
      [
        makeApp({
          store: 'unified',
          trackId: 'unified:1:com.a',
          trackName: 'Perplexity',
          platforms: ['iPhone', 'iPad', 'Android'],
          weightedRating: 4.8,
          totalRatings: 1_200_000,
        }),
        makeApp({
          store: 'unified',
          trackId: 'com.only.android',
          trackName: 'DroidWidget',
          platforms: ['Android'],
          weightedRating: 4.5,
          totalRatings: 420,
          storeMetrics: {
            playStore: {
              rating: 4.5,
              ratings: 420,
              version: '1.0',
            },
          },
        }),
      ],
      {
        store: 'unified',
        developerName: 'PerplexityAI',
        platforms: ['iPhone', 'iPad', 'Android'],
        storeCounts: { appStore: 1, playStore: 2, matched: 1 },
      }
    )

    const splitSvg = renderCard(unifiedSplitSummary, { theme: 'auto' })
    assertValidSvg(splitSvg)
    expect(splitSvg).toContain('Platforms')
    expect(splitSvg).toContain('iOS · Android')
    expect(splitSvg).toContain('>Android<')
    expect(splitSvg).toContain('1.2M ratings')

    // 3. Unified Portfolio Dock (3+ apps, keeps iOS · Android even with 4 platforms, ignores showDownloads)
    const unifiedDockApps = Array.from({ length: 4 }, (_, idx) =>
      makeApp({
        store: 'unified',
        trackId: `unified:${idx}:com.app.${idx}`,
        trackName: `Unified App ${idx + 1}`,
        platforms: ['iPhone', 'iPad', 'Mac', 'Android'],
        installsText: '10M+',
        minInstalls: 10_000_000,
      })
    )
    const unifiedDockSummary = makeSummary(unifiedDockApps, {
      store: 'unified',
      platforms: ['iPhone', 'iPad', 'Mac', 'Android'],
      totalInstalls: 40_000_000,
      storeCounts: { appStore: 4, playStore: 4, matched: 4 },
    })

    const dockSvg = renderCard(unifiedDockSummary, { showDownloads: true })
    assertValidSvg(dockSvg)
    expect(dockSvg).toContain('App Store · Google Play')
    expect(dockSvg).toContain('iOS · Android')
    expect(dockSvg).toContain('Category')
    expect(dockSvg).not.toContain('Downloads')
    expect(dockSvg).not.toContain('40M+')

    // 4. Unified Empty Fallback Card
    const emptyUnifiedSvg = renderCard(
      makeSummary([], { store: 'unified', totalApps: 0, apps: [] })
    )
    assertValidSvg(emptyUnifiedSvg)
    expect(emptyUnifiedSvg).toContain('App Store · Google Play')
    expect(emptyUnifiedSvg).toContain('No Mobile Store Apps Found')
  })
})
