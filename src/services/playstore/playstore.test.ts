import { describe, expect, it, vi } from 'vitest'
import {
  aggregatePlayStoreApps,
  buildPlayAppDetailsUrl,
  buildPlayDeveloperUrl,
  fetchPlayPortfolioSummary,
} from './fetcher'
import {
  extractAfInitDataCallbacks,
  formatPlayCategory,
  normalizePlayVersion,
  parsePlayAppDetailsHtml,
  parsePlayDeveloperHtml,
} from './parser'
import { isValidPlayPackageId, parsePlayStoreInput } from './schema'

function makePlayAppHtml(
  options: {
    name?: string
    author?: string
    categoryEnum?: string
    localizedCategory?: string
    ratingValue?: string | number
    ratingCount?: string | number
    image?: string
    version?: string | null
    minAndroid?: string | null
    minInstalls?: number | null
    releaseEpoch?: number
    updatedEpoch?: number
    omitAf?: boolean
    corruptAf?: boolean
  } = {}
): string {
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: options.name ?? 'Claude by Anthropic',
    operatingSystem: 'ANDROID',
    applicationCategory: options.categoryEnum ?? 'PRODUCTIVITY',
    image:
      options.image ??
      'https://play-lh.googleusercontent.com/YeFCFSW5LkBVdsEAL_fjzxDxTbhKz31j1uZUfDbSaCeM0t4Bi3SqyHTWzWsUsZnbwjofXhYajitG_gr2_B2xil8',
    author: { '@type': 'Person', name: options.author ?? 'Anthropic PBC' },
  }

  if (options.ratingValue !== undefined && options.ratingCount !== undefined) {
    jsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: options.ratingValue,
      ratingCount: options.ratingCount,
    }
  }

  let afScript = ''
  if (options.corruptAf) {
    afScript = `<script>AF_initDataCallback({key: 'ds:5', hash: '1', data: [broken json, sideChannel: {}});</script>`
  } else if (!options.omitAf) {
    const root: unknown[] = new Array(150).fill(null)
    root[0] = [options.name ?? 'Claude by Anthropic']
    root[10] = ['Jul 11, 2024', [options.releaseEpoch ?? 1720736827, 0]]
    if (options.minInstalls !== null) {
      const installs = options.minInstalls ?? 50_000_000
      root[13] = [`${installs.toLocaleString('en-US')}+`, installs, installs + 123, '50M+']
    }
    root[37] = [options.author ?? 'Anthropic PBC']
    root[68] = [options.author ?? 'Anthropic PBC', null, '5320158043050023601']
    root[79] = options.localizedCategory ? [[[options.localizedCategory]]] : null
    const verNode = options.version === null ? [null, []] : [[options.version ?? '1.261205.13']]
    const osNode =
      options.minAndroid === null ? [null, []] : [[[37]], [[[26, options.minAndroid ?? '8.0']]]]
    root[140] = [verNode, osNode]
    root[145] = [['Dec 8, 2026', [options.updatedEpoch ?? 1796703138, 0]]]

    const ds5Payload = JSON.stringify([null, [null, null, root]])
    afScript = `<script>AF_initDataCallback({key: 'ds:5', hash: '14', data:${ds5Payload}, sideChannel: {}});</script>`
  }

  return `<!doctype html><html><head><script type="application/ld+json">${JSON.stringify(jsonLd)}</script></head><body>${afScript}</body></html>`
}

describe('playstore schema', () => {
  it('validates package names, developer IDs, country, and language', () => {
    const parsed = parsePlayStoreInput({
      playDeveloper: '  5700313618786177705  ',
      playApps: 'com.anthropic.claude, ai.perplexity.app.android, com.anthropic.claude',
      playExcludeApps: 'com.example.excluded',
      playCountry: 'KR',
      playLang: 'ko',
    })

    expect(parsed).toEqual({
      playDeveloper: '5700313618786177705',
      playApps: ['com.anthropic.claude', 'ai.perplexity.app.android'],
      playExcludeApps: ['com.example.excluded'],
      playCountry: 'kr',
      playLang: 'ko',
    })

    expect(isValidPlayPackageId('com.whatsapp')).toBe(true)
    expect(isValidPlayPackageId('com.google.android.apps.maps')).toBe(true)
    expect(isValidPlayPackageId('invalid')).toBe(false)
    expect(isValidPlayPackageId('com.evil/../../etc')).toBe(false)

    expect(() => parsePlayStoreInput({ playApps: 'not-a-package' })).toThrow(/package name/i)
    expect(() => parsePlayStoreInput({ playCountry: 'usa' })).toThrow(/2-letter ISO/i)
    expect(() => parsePlayStoreInput({ playLang: 'english!' })).toThrow(/language code/i)
  })
})

describe('playstore HTML parser', () => {
  it('parses JSON-LD + AF_initDataCallback ds:5 including epoch release year, Android version, and installs', () => {
    const html = makePlayAppHtml({
      name: 'Claude by Anthropic',
      author: 'Anthropic PBC',
      categoryEnum: 'PRODUCTIVITY',
      localizedCategory: 'Productivity',
      ratingValue: '4.594407558441162',
      ratingCount: '985212',
      version: '1.261205.13',
      minAndroid: '8.0',
      minInstalls: 50_000_000,
    })

    const app = parsePlayAppDetailsHtml('com.anthropic.claude', html, { country: 'us' })
    expect(app).not.toBeNull()
    expect(app?.store).toBe('playstore')
    expect(app?.trackId).toBe('com.anthropic.claude')
    expect(app?.trackName).toBe('Claude by Anthropic')
    expect(app?.artistName).toBe('Anthropic PBC')
    expect(app?.primaryGenreName).toBe('Productivity')
    expect(app?.weightedRating).toBe(4.6)
    expect(app?.totalRatings).toBe(985212)
    expect(app?.version).toBe('1.261205.13')
    expect(app?.minimumOsVersion).toBe('8.0')
    expect(app?.releaseYear).toBe(2024)
    expect(app?.installsText).toBe('50M+')
    expect(app?.minInstalls).toBe(50_000_000)
    expect(app?.platforms).toEqual(['Android'])
    expect(app?.countriesFound).toEqual(['us'])
  })

  it('normalizes Varies-with-device versions and degrades gracefully when AF_initDataCallback is missing or broken', () => {
    expect(normalizePlayVersion('Varies with device')).toBe('')
    expect(normalizePlayVersion('기기에 따라 다름')).toBe('')
    expect(normalizePlayVersion('v2.4.1')).toBe('2.4.1')
    expect(formatPlayCategory('TRAVEL_AND_LOCAL')).toBe('Travel & Local')
    expect(formatPlayCategory('GAME_ACTION')).toBe('Action')

    const variesHtml = makePlayAppHtml({
      name: 'Google Maps',
      author: 'Google LLC',
      categoryEnum: 'TRAVEL_AND_LOCAL',
      ratingValue: 3.46,
      ratingCount: 19_621_411,
      version: null,
      minAndroid: '9',
      minInstalls: 10_000_000_000,
    })
    const mapsApp = parsePlayAppDetailsHtml('com.google.android.apps.maps', variesHtml, {
      country: 'us',
    })
    expect(mapsApp?.version).toBe('')
    expect(mapsApp?.minimumOsVersion).toBe('9')
    expect(mapsApp?.primaryGenreName).toBe('Travel & Local')
    expect(mapsApp?.installsText).toBe('10B+')

    // Even if Google changes/breaks AF_initDataCallback completely, JSON-LD alone keeps core card working
    const jsonLdOnlyHtml = makePlayAppHtml({
      name: 'Indie Notes',
      author: 'Solo Maker',
      categoryEnum: 'ART_AND_DESIGN',
      ratingValue: '4.9',
      ratingCount: '420',
      corruptAf: true,
    })
    const degraded = parsePlayAppDetailsHtml('com.solo.notes', jsonLdOnlyHtml, { country: 'kr' })
    expect(degraded).not.toBeNull()
    expect(degraded?.trackName).toBe('Indie Notes')
    expect(degraded?.primaryGenreName).toBe('Art & Design')
    expect(degraded?.weightedRating).toBe(4.9)
    expect(degraded?.totalRatings).toBe(420)
    expect(degraded?.version).toBe('')
    expect(degraded?.installsText).toBeUndefined()
  })

  it('extracts balanced AF_initDataCallback blocks even when strings contain ", sideChannel:"', () => {
    const html = `<script>AF_initDataCallback({key: 'ds:5', hash: '1', data:["hello, sideChannel: fake", [1, 2]], sideChannel: {}});</script>`
    const blocks = extractAfInitDataCallbacks(html)
    expect(blocks.get('ds:5')).toEqual(['hello, sideChannel: fake', [1, 2]])
  })

  it('parses developer pages (both dev?id and developer?id) and deduplicates packages', () => {
    const devHtml = `
      <!doctype html>
      <html>
        <head>
          <meta property="og:title" content="Android Apps by PerplexityAI on Google Play" />
        </head>
        <body>
          <a href="/store/apps/details?id=ai.perplexity.app.android">Perplexity</a>
          <a href="/store/apps/details?id=ai.perplexity.comet">Comet</a>
          <a href="/store/apps/details?id=ai.perplexity.app.android">Duplicate</a>
          <script>AF_initDataCallback({key: 'ds:3', hash: '1', data:[["ai.perplexity.extra", 7]], sideChannel: {}});</script>
        </body>
      </html>
    `
    const parsed = parsePlayDeveloperHtml(devHtml)
    expect(parsed.developerName).toBe('PerplexityAI')
    expect(parsed.packageIds).toEqual([
      'ai.perplexity.app.android',
      'ai.perplexity.comet',
      'ai.perplexity.extra',
    ])
  })
})

describe('playstore fetcher & aggregator', () => {
  it('builds /dev?id= for numeric IDs and /developer?id= for developer names', () => {
    expect(buildPlayDeveloperUrl('5700313618786177705', 'kr', 'ko')).toBe(
      'https://play.google.com/store/apps/dev?id=5700313618786177705&gl=kr&hl=ko'
    )
    expect(buildPlayDeveloperUrl('Google LLC', 'us', 'en')).toBe(
      'https://play.google.com/store/apps/developer?id=Google%20LLC&gl=us&hl=en'
    )
    expect(buildPlayAppDetailsUrl('com.anthropic.claude', 'kr', 'ko')).toBe(
      'https://play.google.com/store/apps/details?id=com.anthropic.claude&gl=kr&hl=ko'
    )
  })

  it('merges playDeveloper + explicit playApps, applies exclusions, retries 503, and skips 404 apps', async () => {
    const devHtml = `
      <html><head><title>Android Apps by Maker Studio on Google Play</title></head>
      <body>
        <a href="/store/apps/details?id=com.maker.alpha">Alpha</a>
        <a href="/store/apps/details?id=com.maker.excluded">Excluded</a>
        <a href="/store/apps/details?id=com.maker.missing">Missing</a>
      </body></html>
    `
    const alphaHtml = makePlayAppHtml({
      name: 'Alpha',
      author: 'Maker Studio',
      ratingValue: '4.9',
      ratingCount: '100',
      minInstalls: 100_000,
    })
    const betaHtml = makePlayAppHtml({
      name: 'Beta',
      author: 'Maker Studio',
      ratingValue: '4.5',
      ratingCount: '300',
      minInstalls: 500_000,
    })

    let betaAttempts = 0
    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      if (url.includes('/store/apps/developer?id=Maker%20Studio')) {
        return new Response(devHtml, { status: 200 })
      }
      if (url.includes('id=com.maker.alpha')) {
        return new Response(alphaHtml, { status: 200 })
      }
      if (url.includes('id=com.maker.beta')) {
        betaAttempts++
        if (betaAttempts === 1) {
          return new Response('Busy', { status: 503 })
        }
        return new Response(betaHtml, { status: 200 })
      }
      if (url.includes('id=com.maker.missing')) {
        return new Response('Not Found', { status: 404 })
      }
      return new Response('Not Found', { status: 404 })
    })

    const summary = await fetchPlayPortfolioSummary(
      {
        playDeveloper: 'Maker Studio',
        playApps: ['com.maker.beta'],
        playExcludeApps: ['com.maker.excluded'],
        playCountry: 'us',
        playLang: 'en',
      },
      {
        fetchImpl: mockFetch as typeof fetch,
        sleepImpl: async () => undefined,
      }
    )

    expect(summary.store).toBe('playstore')
    expect(summary.developerName).toBe('Maker Studio')
    expect(summary.totalApps).toBe(2)
    expect(summary.apps.map(a => a.trackId)).toEqual(['com.maker.beta', 'com.maker.alpha'])
    // Count-weighted average: (4.5 * 300 + 4.9 * 100) / 400 = 4.6
    expect(summary.weightedRating).toBe(4.6)
    expect(summary.totalRatings).toBe(400)
    expect(summary.totalInstalls).toBe(600_000)
    expect(betaAttempts).toBe(2)
  })

  it('honors preferredOrder for <=2 explicit apps without developer ID', () => {
    const first = parsePlayAppDetailsHtml(
      'com.app.first',
      makePlayAppHtml({ name: 'First', ratingValue: '4.5', ratingCount: '10' }),
      { country: 'us' }
    )!
    const second = parsePlayAppDetailsHtml(
      'com.app.second',
      makePlayAppHtml({ name: 'Second', ratingValue: '4.9', ratingCount: '9999' }),
      { country: 'us' }
    )!

    const summary = aggregatePlayStoreApps([second, first], {
      country: 'us',
      preferredOrder: ['com.app.first', 'com.app.second'],
    })
    expect(summary.apps.map(a => a.trackId)).toEqual(['com.app.first', 'com.app.second'])
  })
})
