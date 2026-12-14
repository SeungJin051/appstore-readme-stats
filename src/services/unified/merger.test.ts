import { describe, expect, it } from 'vitest'
import type { AggregatedApp, PortfolioSummary } from '@/services/types'
import {
  mergePortfoliosToUnified,
  normalizeFullAppTitle,
  normalizeMainAppTitle,
  parseAppPairs,
} from './merger'

function makeApp(overrides: Partial<AggregatedApp>): AggregatedApp {
  return {
    store: 'appstore',
    trackId: 1001,
    trackName: 'Sample App',
    artistName: 'Maker Lab',
    primaryGenreName: 'Productivity',
    artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/100x100bb.png',
    version: '1.0.0',
    minimumOsVersion: '16.0',
    releaseYear: 2024,
    weightedRating: 4.8,
    totalRatings: 100,
    platforms: ['iPhone', 'iPad'],
    countriesFound: ['us'],
    ...overrides,
  }
}

function makeSummary(
  store: 'appstore' | 'playstore',
  apps: AggregatedApp[],
  overrides: Partial<PortfolioSummary> = {}
): PortfolioSummary {
  return {
    store,
    developerName: 'Maker Lab',
    totalApps: apps.length,
    weightedRating: 4.8,
    totalRatings: apps.reduce((s, a) => s + a.totalRatings, 0),
    topGenre: apps[0]?.primaryGenreName ?? 'Productivity',
    platforms: store === 'playstore' ? ['Android'] : ['iPhone', 'iPad'],
    sinceYear: 2023,
    countriesQueried: ['us'],
    apps,
    ...overrides,
  }
}

describe('parseAppPairs', () => {
  it('parses both appStoreId=playPackageId and reversed order, deduplicating pairs', () => {
    expect(
      parseAppPairs(
        '6473753684=com.anthropic.claude, ai.perplexity.app.android=1668000334, 6473753684=com.anthropic.claude'
      )
    ).toEqual([
      { appStoreId: '6473753684', playAppId: 'com.anthropic.claude' },
      { appStoreId: '1668000334', playAppId: 'ai.perplexity.app.android' },
    ])
  })

  it('accepts full App Store & Google Play URLs with =, spaces, or reversed order', () => {
    expect(
      parseAppPairs(
        [
          'https://apps.apple.com/us/app/claude-by-anthropic/id6473753684 = https://play.google.com/store/apps/details?id=com.anthropic.claude&hl=ko',
          'https://play.google.com/store/apps/details?id=ai.perplexity.app.android https://apps.apple.com/kr/app/id1668000334',
        ].join('\n')
      )
    ).toEqual([
      { appStoreId: '6473753684', playAppId: 'com.anthropic.claude' },
      { appStoreId: '1668000334', playAppId: 'ai.perplexity.app.android' },
    ])
  })

  it('rejects malformed or invalid pair entries', () => {
    expect(() => parseAppPairs('6473753684')).toThrow(/Invalid pair_apps/i)
    expect(() => parseAppPairs('12345=67890')).toThrow(/Invalid pair_apps/i)
    expect(() => parseAppPairs('com.a.b=com.c.d')).toThrow(/Invalid pair_apps/i)
    expect(() =>
      parseAppPairs(
        'https://apps.apple.com/us/developer/id12345=https://play.google.com/store/apps/details?id=com.a.b'
      )
    ).toThrow(/Invalid pair_apps/i)
  })
})

describe('title normalization & mergePortfoliosToUnified', () => {
  it('strips "by <developer>" and marketing subtitles without false-merging sub-products', () => {
    expect(normalizeFullAppTitle('Claude by Anthropic')).toBe('claude')
    expect(normalizeMainAppTitle('Perplexity: AI Agent & Search')).toBe('perplexity')
    expect(normalizeMainAppTitle('Perplexity - Ask Anything')).toBe('perplexity')
    expect(normalizeMainAppTitle('Comet - AI Browser & Assistant')).toBe('comet')
    expect(normalizeMainAppTitle('Comet: AI Browser')).toBe('comet')

    // Distinct sub-products must NOT collide
    expect(normalizeMainAppTitle('YouTube')).not.toBe(normalizeMainAppTitle('YouTube Kids'))
    expect(normalizeMainAppTitle('Google')).not.toBe(normalizeMainAppTitle('Google Maps'))
    expect(normalizeMainAppTitle('Google Docs')).not.toBe(normalizeMainAppTitle('Google Drive'))
  })

  it('unconditionally merges 1:1 single-app cross-platform portfolios even with localized names', () => {
    const ios = makeSummary('appstore', [
      makeApp({
        trackId: 6473753684,
        trackName: 'Claude by Anthropic',
        weightedRating: 4.8,
        totalRatings: 100,
        releaseYear: 2024,
      }),
    ])
    const play = makeSummary(
      'playstore',
      [
        makeApp({
          store: 'playstore',
          trackId: 'com.anthropic.claude',
          trackName: '클로드 AI',
          weightedRating: 4.6,
          totalRatings: 300,
          releaseYear: 2024,
          platforms: ['Android'],
          countriesFound: ['kr'],
        }),
      ],
      { countriesQueried: ['kr'] }
    )

    const unified = mergePortfoliosToUnified(ios, play)
    expect(unified.store).toBe('unified')
    expect(unified.totalApps).toBe(1)
    expect(unified.storeCounts).toEqual({ appStore: 1, playStore: 1, matched: 1 })
    expect(unified.totalRatings).toBe(400)
    // Weighted average: (4.8 * 100 + 4.6 * 300) / 400 = 4.65 -> 4.7
    expect(unified.weightedRating).toBe(4.7)
    expect(unified.platforms).toEqual(['iPhone', 'iPad', 'Android'])
    expect(unified.countriesQueried).toEqual(['us', 'kr'])
    expect(unified.apps[0]?.storeMetrics?.appStore?.rating).toBe(4.8)
    expect(unified.apps[0]?.storeMetrics?.playStore?.rating).toBe(4.6)
  })

  it('deduplicates multi-app portfolios via automatic name matching while preventing false merges and honoring explicit pair_apps', () => {
    const ios = makeSummary('appstore', [
      makeApp({
        trackId: 1,
        trackName: 'Perplexity: AI Agent & Search',
        weightedRating: 4.9,
        totalRatings: 500,
        releaseYear: 2023,
      }),
      makeApp({
        trackId: 2,
        trackName: 'YouTube',
        weightedRating: 4.7,
        totalRatings: 1000,
        releaseYear: 2012,
      }),
      makeApp({
        trackId: 3,
        trackName: 'FocusNote',
        weightedRating: 5.0,
        totalRatings: 50,
        releaseYear: 2025,
      }),
    ])

    const play = makeSummary('playstore', [
      makeApp({
        store: 'playstore',
        trackId: 'ai.perplexity.app.android',
        trackName: 'Perplexity - Ask Anything',
        weightedRating: 4.5,
        totalRatings: 500,
        releaseYear: 2023,
        platforms: ['Android'],
      }),
      makeApp({
        store: 'playstore',
        trackId: 'com.google.android.apps.youtube.kids',
        trackName: 'YouTube Kids',
        weightedRating: 4.4,
        totalRatings: 200,
        releaseYear: 2015,
        platforms: ['Android'],
      }),
      makeApp({
        store: 'playstore',
        trackId: 'com.maker.korean.note',
        trackName: '포커스 노트',
        weightedRating: 4.6,
        totalRatings: 50,
        releaseYear: 2025,
        platforms: ['Android'],
      }),
    ])

    // Without explicit pair_apps: Perplexity matches automatically, YouTube != YouTube Kids, FocusNote != 포커스 노트 -> 5 unique apps
    const autoMerged = mergePortfoliosToUnified(ios, play)
    expect(autoMerged.totalApps).toBe(5)
    expect(autoMerged.storeCounts).toEqual({ appStore: 3, playStore: 3, matched: 1 })

    // With explicit pair_apps: FocusNote <-> com.maker.korean.note also merges -> 4 unique apps!
    const pairedMerged = mergePortfoliosToUnified(ios, play, {
      pairs: [{ appStoreId: '3', playAppId: 'com.maker.korean.note' }],
    })
    expect(pairedMerged.totalApps).toBe(4)
    expect(pairedMerged.storeCounts).toEqual({ appStore: 3, playStore: 3, matched: 2 })
    const focus = pairedMerged.apps.find(a => a.trackName === 'FocusNote')
    expect(focus?.platforms).toEqual(['iPhone', 'iPad', 'Android'])
    expect(focus?.totalRatings).toBe(100)
    expect(focus?.weightedRating).toBe(4.8)
    expect(pairedMerged.sinceYear).toBe(2012)
  })
})
