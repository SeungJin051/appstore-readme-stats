import { describe, expect, it, vi } from 'vitest'
import {
  aggregateStorefrontResults,
  buildItunesLookupUrls,
  extractPlatforms,
  fetchPortfolioSummary,
  recomputeSummaryFromApps,
} from './aggregator'
import { ItunesLookupResponseSchema } from './schema'

describe('extractPlatforms', () => {
  it('extracts iPhone, iPad, Mac, and Vision in Apple ecosystem order', () => {
    expect(
      extractPlatforms([
        'RealityDevice-RealityDevice',
        'iPadProFifthGen-iPadProFifthGen',
        'iPhone16Pro-iPhone16Pro',
        'MacDesktop-MacDesktop',
      ])
    ).toEqual(['iPhone', 'iPad', 'Mac', 'Vision'])
  })

  it('adds Mac for mac-software kind and defaults to iPhone when supportedDevices is missing', () => {
    expect(extractPlatforms([], 'mac-software')).toEqual(['Mac'])
    expect(extractPlatforms(undefined, 'software')).toEqual(['iPhone'])
  })
})

describe('aggregateStorefrontResults', () => {
  it('handles Trap A: extracts developer name from results[0] artist object and filters non-software records', () => {
    const summary = aggregateStorefrontResults([
      {
        country: 'us',
        results: [
          { wrapperType: 'artist', artistId: 999, artistName: 'Genie Studio' },
          { wrapperType: 'track', kind: 'ebook', trackId: 500, trackName: 'Swift Guide Book' },
          {
            wrapperType: 'software',
            kind: 'software',
            trackId: 1001,
            trackName: 'FocusTimer',
            artistName: 'Genie Studio LLC',
            primaryGenreName: 'Productivity',
            artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/100x100bb.jpg',
            version: '2.4.1',
            minimumOsVersion: '16.0',
            releaseDate: '2022-05-10T07:00:00Z',
            currentVersionReleaseDate: '2026-01-12T07:00:00Z',
            averageUserRating: 4.8,
            userRatingCount: 240,
            supportedDevices: ['iPhone15-iPhone15', 'iPadAir5-iPadAir5'],
          },
        ],
      },
    ])

    expect(summary.developerName).toBe('Genie Studio')
    expect(summary.totalApps).toBe(1)
    expect(summary.apps[0]?.trackId).toBe(1001)
    expect(summary.apps[0]?.platforms).toEqual(['iPhone', 'iPad'])
    expect(summary.sinceYear).toBe(2022)
    expect(summary.topGenre).toBe('Productivity')
  })

  it('handles Korean-only app where US storefront returns 0 results', () => {
    const summary = aggregateStorefrontResults([
      { country: 'us', results: [] },
      {
        country: 'kr',
        results: [
          {
            wrapperType: 'track',
            kind: 'software',
            trackId: 2001,
            trackName: '지니 가계부',
            artistName: 'SeungJin',
            primaryGenreName: 'Finance',
            artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/kr100.png',
            version: '1.3.0',
            minimumOsVersion: '17.0',
            releaseDate: '2024-03-01T00:00:00Z',
            averageUserRating: 4.9,
            userRatingCount: 82,
            supportedDevices: ['iPhone15Pro-iPhone15Pro'],
          },
        ],
      },
    ])

    expect(summary.totalApps).toBe(1)
    expect(summary.developerName).toBe('SeungJin')
    expect(summary.apps[0]?.trackName).toBe('지니 가계부')
    expect(summary.apps[0]?.countriesFound).toEqual(['kr'])
    expect(summary.totalRatings).toBe(82)
    expect(summary.weightedRating).toBe(4.9)
  })

  it('handles Trap B: deduplicates KR+US duplicate trackId and computes count-weighted average rating', () => {
    const summary = aggregateStorefrontResults([
      {
        country: 'kr',
        results: [
          {
            wrapperType: 'track',
            kind: 'software',
            trackId: 3001,
            trackName: '데일리 습관',
            artistName: 'Maker Lab',
            primaryGenreName: 'Productivity',
            artworkUrl100: 'https://is1-ssl.mzstatic.com/kr-icon.png',
            version: '3.0.0',
            releaseDate: '2023-08-01T00:00:00Z',
            averageUserRating: 4.9,
            userRatingCount: 100,
            supportedDevices: ['iPhone15-iPhone15'],
          },
        ],
      },
      {
        country: 'us',
        results: [
          {
            wrapperType: 'track',
            kind: 'software',
            trackId: 3001,
            trackName: 'Daily Habit',
            artistName: 'Maker Lab',
            primaryGenreName: 'Productivity',
            artworkUrl100: 'https://is1-ssl.mzstatic.com/us-icon.png',
            version: '3.0.0',
            releaseDate: '2023-08-01T00:00:00Z',
            averageUserRating: 4.5,
            userRatingCount: 50,
            supportedDevices: ['iPhone15-iPhone15', 'iPadPro-iPadPro'],
          },
        ],
      },
    ])

    // Must count as 1 app, NOT 2
    expect(summary.totalApps).toBe(1)
    // Primary storefront (kr) metadata preserved
    expect(summary.apps[0]?.trackName).toBe('데일리 습관')
    // Weighted average: (4.9*100 + 4.5*50) / 150 = 715 / 150 = 4.7666 -> 4.8
    expect(summary.totalRatings).toBe(150)
    expect(summary.weightedRating).toBe(4.8)
    expect(summary.apps[0]?.weightedRating).toBe(4.8)
    expect(summary.apps[0]?.platforms).toEqual(['iPhone', 'iPad'])
    expect(summary.apps[0]?.countriesFound).toEqual(['kr', 'us'])
  })

  it('prevents double-counting when artistId and apps return the same trackId in the same country', () => {
    const duplicateTrack = {
      wrapperType: 'track',
      kind: 'software',
      trackId: 4001,
      trackName: 'OverlapApp',
      artistName: 'Dev',
      primaryGenreName: 'Utilities',
      averageUserRating: 4.6,
      userRatingCount: 40,
    }

    const summary = aggregateStorefrontResults([
      {
        country: 'kr',
        results: [duplicateTrack, duplicateTrack],
      },
    ])

    expect(summary.totalApps).toBe(1)
    expect(summary.totalRatings).toBe(40)
  })

  it('tracks cold-start apps with fewer than 5 reviews accurately', () => {
    const summary = aggregateStorefrontResults([
      {
        country: 'kr',
        results: [
          {
            wrapperType: 'track',
            kind: 'software',
            trackId: 5001,
            trackName: 'Fresh Indie App',
            artistName: 'Indie Dev',
            primaryGenreName: 'Developer Tools',
            version: '1.0.2',
            minimumOsVersion: '17.0',
            releaseDate: '2026-02-01T00:00:00Z',
            averageUserRating: 5.0,
            userRatingCount: 3,
          },
        ],
      },
    ])

    expect(summary.totalApps).toBe(1)
    expect(summary.totalRatings).toBe(3)
    expect(summary.weightedRating).toBe(5)
    expect(summary.sinceYear).toBe(2026)
  })

  it('excludes specific trackIds via excludeApps without affecting remaining apps', () => {
    const summary = aggregateStorefrontResults(
      [
        {
          country: 'kr',
          results: [
            { wrapperType: 'artist', artistId: 10, artistName: 'Maker' },
            {
              wrapperType: 'software',
              kind: 'software',
              trackId: 111,
              trackName: 'KeepMe',
              averageUserRating: 4.9,
              userRatingCount: 100,
            },
            {
              wrapperType: 'software',
              kind: 'software',
              trackId: 222,
              trackName: 'LegacyTestApp',
              averageUserRating: 2.0,
              userRatingCount: 50,
            },
          ],
        },
      ],
      { excludeApps: ['222'] }
    )

    expect(summary.totalApps).toBe(1)
    expect(summary.apps.map(a => a.trackId)).toEqual([111])
    expect(summary.totalRatings).toBe(100)
    expect(summary.weightedRating).toBe(4.9)
  })
})

describe('buildItunesLookupUrls & fetchPortfolioSummary', () => {
  it('batches multiple app IDs into a single lookup URL per country', () => {
    const urls = buildItunesLookupUrls({ artistId: undefined, apps: ['111', '222', '333'] }, 'kr')
    expect(urls).toEqual([
      'https://itunes.apple.com/lookup?id=111,222,333&country=kr&entity=software',
    ])
  })

  it('fetches hybrid artistId + apps across countries and retries once on HTTP 429', async () => {
    let attempts = 0
    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      attempts += 1
      if (attempts === 1) {
        return new Response('Too Many Requests', { status: 429 })
      }
      if (url.includes('id=999')) {
        return new Response(
          JSON.stringify({
            resultCount: 2,
            results: [
              { wrapperType: 'artist', artistId: 999, artistName: 'Genie' },
              {
                wrapperType: 'track',
                kind: 'software',
                trackId: 101,
                trackName: 'Personal App',
                primaryGenreName: 'Productivity',
                averageUserRating: 4.8,
                userRatingCount: 100,
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }
      return new Response(
        JSON.stringify({
          resultCount: 1,
          results: [
            {
              wrapperType: 'track',
              kind: 'software',
              trackId: 202,
              trackName: 'Company App',
              primaryGenreName: 'Finance',
              averageUserRating: 4.4,
              userRatingCount: 100,
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    })

    const summary = await fetchPortfolioSummary(
      { artistId: '999', apps: ['202'], countries: ['kr'] },
      { fetchImpl: mockFetch as typeof fetch, sleepImpl: async () => {}, maxRetries: 2 }
    )

    expect(summary.developerName).toBe('Genie')
    expect(summary.totalApps).toBe(2)
    expect(summary.totalRatings).toBe(200)
    // (4.8*100 + 4.4*100) / 200 = 4.6
    expect(summary.weightedRating).toBe(4.6)
    expect(mockFetch).toHaveBeenCalledTimes(3)
  })

  it('requests limit=200 for artistId lookups and does not retry permanent 4xx errors', async () => {
    const urls = buildItunesLookupUrls({ artistId: '281956209', apps: [] }, 'us')
    expect(urls).toEqual([
      'https://itunes.apple.com/lookup?id=281956209&country=us&entity=software&limit=200',
    ])

    const mockFetch404 = vi.fn(async () => new Response('Not Found', { status: 404 }))
    await expect(
      fetchPortfolioSummary(
        { artistId: '281956209', apps: [], countries: ['us'] },
        { fetchImpl: mockFetch404 as typeof fetch, sleepImpl: async () => {}, maxRetries: 2 }
      )
    ).rejects.toThrow(/HTTP 404/i)
    expect(mockFetch404).toHaveBeenCalledTimes(1)
  })

  it('does not dilute weighted rating when primary storefront has count > 0 with missing/0 averageUserRating', () => {
    const summary = aggregateStorefrontResults([
      {
        country: 'kr',
        results: [
          {
            wrapperType: 'software',
            kind: 'software',
            trackId: 7001,
            trackName: 'GlobalApp',
            artistName: 'Dev',
            averageUserRating: 0,
            userRatingCount: 50,
          },
        ],
      },
      {
        country: 'us',
        results: [
          {
            wrapperType: 'software',
            kind: 'software',
            trackId: 7001,
            trackName: 'GlobalApp',
            artistName: 'Dev',
            averageUserRating: 4.8,
            userRatingCount: 100,
          },
        ],
      },
    ])
    expect(summary.totalRatings).toBe(100)
    expect(summary.weightedRating).toBe(4.8)
    expect(summary.apps[0]?.weightedRating).toBe(4.8)
  })

  it('survives null optional fields from Apple iTunes API and recomputes summary after filtering', () => {
    const parsed = ItunesLookupResponseSchema.parse({
      resultCount: 1,
      results: [
        {
          wrapperType: 'software',
          kind: 'software',
          trackId: 8001,
          trackName: 'NullSafeApp',
          artistName: null,
          primaryGenreName: null,
          artworkUrl100: 'http://insecure.example/icon.png',
          averageUserRating: null,
          userRatingCount: null,
          supportedDevices: null,
        },
      ],
    })
    expect(parsed.results).toHaveLength(1)
    const summary = aggregateStorefrontResults([{ country: 'us', results: parsed.results }])
    expect(summary.totalApps).toBe(1)
    expect(summary.apps[0]?.artworkUrl100).toBe('')

    const twoAppSummary = aggregateStorefrontResults([
      {
        country: 'us',
        results: [
          {
            wrapperType: 'software',
            kind: 'software',
            trackId: 1,
            trackName: 'Alpha',
            primaryGenreName: 'Games',
            releaseDate: '2020-01-01T00:00:00Z',
            averageUserRating: 4.0,
            userRatingCount: 100,
            supportedDevices: ['iPhone15-iPhone15', 'MacDesktop-MacDesktop'],
          },
          {
            wrapperType: 'software',
            kind: 'software',
            trackId: 2,
            trackName: 'Beta',
            primaryGenreName: 'Productivity',
            releaseDate: '2024-06-01T00:00:00Z',
            averageUserRating: 5.0,
            userRatingCount: 100,
            supportedDevices: ['iPhone15-iPhone15'],
          },
        ],
      },
    ])
    const onlyBeta = twoAppSummary.apps.filter(a => a.trackId === 2)
    const recomputed = recomputeSummaryFromApps(onlyBeta, twoAppSummary)
    expect(recomputed.totalApps).toBe(1)
    expect(recomputed.topGenre).toBe('Productivity')
    expect(recomputed.sinceYear).toBe(2024)
    expect(recomputed.platforms).toEqual(['iPhone'])
    expect(recomputed.weightedRating).toBe(5)
  })
})
