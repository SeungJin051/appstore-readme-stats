import type { GitHubStatsSummary } from '@/services/github/fetcher'
import type { PortfolioSummary } from '@/services/types'
import type { CardMode } from '@/services/unified/merger'

export interface SamplePreset {
  id: string
  label: string
  description: string
  sampleArtistId?: string
  sampleApps?: string[]
  samplePlayDeveloper?: string
  samplePlayApps?: string[]
  sampleCardMode?: CardMode
  appStoreSummary?: PortfolioSummary
  playStoreSummary?: PortfolioSummary
  summary: PortfolioSummary
}

const YOUTUBE = {
  trackId: 544007664,
  trackName: 'YouTube',
  artistName: 'Google',
  primaryGenreName: 'Photo & Video',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/6c/4b/03/6c4b03a5-e5ed-bc74-e71f-e9f2bb3ec97b/logo_youtube_2024_q4_color-0-0-1x_U007emarketing-0-0-0-7-0-0-0-85-220.png/100x100bb.jpg',
  version: '21.49.5',
  minimumOsVersion: '17.0',
  releaseYear: 2012,
  weightedRating: 4.7,
  totalRatings: 50226545,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const GOOGLE_DRIVE = {
  trackId: 507874739,
  trackName: 'Google Drive',
  artistName: 'Google',
  primaryGenreName: 'Productivity',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/0f/c8/e7/0fc8e7be-d7c8-788a-671a-03ec1de4582d/drive_2026_ios-0-0-1x_U007epad-0-0-0-1-0-0-sRGB-0-0-85-220.png/100x100bb.jpg',
  version: '4.2646.41001',
  minimumOsVersion: '17.0',
  releaseYear: 2012,
  weightedRating: 4.8,
  totalRatings: 7975058,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const GOOGLE_MAPS = {
  trackId: 585027354,
  trackName: 'Google Maps',
  artistName: 'Google',
  primaryGenreName: 'Navigation',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/21/8f/d1/218fd144-77c9-b26d-fe24-5bc172909c65/maps_2025-0-0-1x_U007epad-0-0-0-1-0-0-sRGB-0-0-85-220.png/100x100bb.jpg',
  version: '26.49.0',
  minimumOsVersion: '16.0',
  releaseYear: 2012,
  weightedRating: 4.7,
  totalRatings: 7489884,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const GOOGLE_APP = {
  trackId: 284815942,
  trackName: 'Google',
  artistName: 'Google',
  primaryGenreName: 'Utilities',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/94/cd/32/94cd32d1-0249-b241-d493-617b6f03853c/SuperG_ios26-0-0-1x_U007epad-0-0-0-1-0-0-sRGB-0-0-0-85-220.png/100x100bb.jpg',
  version: '449.2',
  minimumOsVersion: '17.0',
  releaseYear: 2019,
  weightedRating: 4.6,
  totalRatings: 5472324,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const GOOGLE_CHROME = {
  trackId: 535886823,
  trackName: 'Google Chrome',
  artistName: 'Google',
  primaryGenreName: 'Utilities',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/5e/76/4e/5e764e10-747b-7e2f-009c-15d2e7d5c3f1/AppIcon-0-0-1x_U007epad-0-0-0-1-0-0-sRGB-85-220.png/100x100bb.jpg',
  version: '159.0.8154.57',
  minimumOsVersion: '18.0',
  releaseYear: 2012,
  weightedRating: 4.7,
  totalRatings: 4171724,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const GOOGLE_DOCS = {
  trackId: 842842640,
  trackName: 'Google Docs',
  artistName: 'Google',
  primaryGenreName: 'Productivity',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/81/c9/22/81c922f0-1748-770a-a46a-859a70e2564e/docs_2026_ios-0-0-1x_U007epad-0-0-0-1-0-0-0-0-85-220.png/100x100bb.jpg',
  version: '1.2026.48103',
  minimumOsVersion: '17.0',
  releaseYear: 2014,
  weightedRating: 4.8,
  totalRatings: 3337742,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const CLAUDE = {
  trackId: 6473753684,
  trackName: 'Claude by Anthropic',
  artistName: 'Anthropic PBC',
  primaryGenreName: 'Productivity',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/f2/cb/db/f2cbdb69-e940-3a5b-8d08-9316b8b454f7/AppIcon-0-0-1x_U007epad-0-0-0-1-0-85-220.png/100x100bb.jpg',
  version: '1.261204.19',
  minimumOsVersion: '18.0',
  releaseYear: 2024,
  weightedRating: 4.7,
  totalRatings: 359700,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const PERPLEXITY = {
  trackId: 1668000334,
  trackName: 'Perplexity: AI Agent & Search',
  artistName: 'Perplexity AI, Inc.',
  primaryGenreName: 'Productivity',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/7f/d4/63/7fd4634b-0c07-1902-ae9a-6741299f8611/AppIcon-0-0-1x_U007epad-0-0-0-1-0-85-220.png/100x100bb.jpg',
  version: '26.48.0',
  minimumOsVersion: '18.0',
  releaseYear: 2023,
  weightedRating: 4.8,
  totalRatings: 533336,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const COMET = {
  trackId: 6748622471,
  trackName: 'Comet - AI Browser & Assistant',
  artistName: 'Perplexity AI, Inc.',
  primaryGenreName: 'Utilities',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/53/aa/97/53aa97f3-8b8f-e9f9-dfa3-b989d4df59e6/AppIcon-0-0-1x_U007epad-0-1-85-220.png/100x100bb.jpg',
  version: '26.46.0',
  minimumOsVersion: '18.0',
  releaseYear: 2026,
  weightedRating: 4.8,
  totalRatings: 7879,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const GITHUB = {
  trackId: 1477376905,
  trackName: 'GitHub',
  artistName: 'GitHub',
  primaryGenreName: 'Developer Tools',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/16/f2/72/16f272fc-409b-b52b-f788-a85bb36869b4/AppIcon-0-0-1x_U007epad-0-1-85-220.png/100x100bb.jpg',
  version: '1.287.0',
  minimumOsVersion: '17.0',
  releaseYear: 2020,
  weightedRating: 4.8,
  totalRatings: 41016,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'portfolio-dock',
    label: 'Google (77 Apps)',
    description:
      'Mode B — Real artist_id: 281956209 (YouTube, Drive, Maps, Google, Chrome, Docs +71)',
    sampleArtistId: '281956209',
    summary: {
      developerName: 'Google',
      totalApps: 77,
      weightedRating: 4.7,
      totalRatings: 100500000,
      topGenre: 'Productivity',
      platforms: ['iPhone', 'iPad', 'Mac'],
      sinceYear: 2008,
      countriesQueried: ['us'],
      apps: [YOUTUBE, GOOGLE_DRIVE, GOOGLE_MAPS, GOOGLE_APP, GOOGLE_CHROME, GOOGLE_DOCS],
    },
  },
  {
    id: 'single-spotlight',
    label: 'Claude (1 App)',
    description: 'Mode A (1 App) — Claude by Anthropic App Store product sheet',
    sampleApps: ['6473753684'],
    summary: {
      developerName: 'Anthropic PBC',
      totalApps: 1,
      weightedRating: CLAUDE.weightedRating,
      totalRatings: CLAUDE.totalRatings,
      topGenre: CLAUDE.primaryGenreName,
      platforms: CLAUDE.platforms,
      sinceYear: CLAUDE.releaseYear,
      countriesQueried: ['us'],
      apps: [CLAUDE],
    },
  },
  {
    id: 'two-app-bento',
    label: 'Perplexity AI (2 Apps)',
    description: 'Mode A (2 Apps) — Real artist_id: 1668000336 (Perplexity & Comet)',
    sampleArtistId: '1668000336',
    summary: {
      developerName: 'Perplexity AI, Inc.',
      totalApps: 2,
      weightedRating: 4.8,
      totalRatings: PERPLEXITY.totalRatings + COMET.totalRatings,
      topGenre: 'Productivity',
      platforms: ['iPhone', 'iPad'],
      sinceYear: 2023,
      countriesQueried: ['us'],
      apps: [PERPLEXITY, COMET],
    },
  },
  {
    id: 'cold-start',
    label: 'Cold-Start (< 3 Reviews)',
    description: 'Early release preview with engineering metrics',
    sampleApps: ['1477376905'],
    summary: {
      developerName: 'GitHub',
      totalApps: 1,
      weightedRating: 0,
      totalRatings: 2,
      topGenre: GITHUB.primaryGenreName,
      platforms: GITHUB.platforms,
      sinceYear: 2026,
      countriesQueried: ['us'],
      apps: [
        {
          ...GITHUB,
          releaseYear: 2026,
          weightedRating: 0,
          totalRatings: 2,
        },
      ],
    },
  },
  {
    id: 'play-single',
    label: 'Google Play: Claude',
    description: 'Google Play Single App Sheet (com.anthropic.claude)',
    samplePlayApps: ['com.anthropic.claude'],
    summary: {
      store: 'playstore',
      developerName: 'Anthropic PBC',
      totalApps: 1,
      weightedRating: 4.6,
      totalRatings: 985212,
      totalInstalls: 50000000,
      topGenre: 'Productivity',
      platforms: ['Android'],
      sinceYear: 2024,
      countriesQueried: ['us'],
      apps: [
        {
          store: 'playstore',
          trackId: 'com.anthropic.claude',
          trackName: 'Claude by Anthropic',
          artistName: 'Anthropic PBC',
          primaryGenreName: 'Productivity',
          artworkUrl100:
            'https://play-lh.googleusercontent.com/YeFCFSW5LkBVdsEAL_fjzxDxTbhKz31j1uZUfDbSaCeM0t4Bi3SqyHTWzWsUsZnbwjofXhYajitG_gr2_B2xil8=s200-rp',
          version: '1.261207.19',
          minimumOsVersion: '8.0',
          releaseYear: 2024,
          weightedRating: 4.6,
          totalRatings: 985212,
          installsText: '50M+',
          minInstalls: 50000000,
          platforms: ['Android'],
          countriesFound: ['us'],
        },
      ],
    },
  },
  {
    id: 'play-dock',
    label: 'Google Play: Google LLC',
    description: 'Google Play Portfolio Dock (play_developer: 5700313618786177705)',
    samplePlayDeveloper: '5700313618786177705',
    summary: {
      store: 'playstore',
      developerName: 'Google LLC',
      totalApps: 11,
      weightedRating: 4.5,
      totalRatings: 277700000,
      totalInstalls: 10000000000,
      topGenre: 'Tools',
      platforms: ['Android'],
      sinceYear: 2010,
      countriesQueried: ['us'],
      apps: [
        {
          ...YOUTUBE,
          store: 'playstore',
          trackId: 'com.google.android.youtube',
          artistName: 'Google LLC',
          minimumOsVersion: '8.0',
          installsText: '10B+',
          minInstalls: 10000000000,
          platforms: ['Android'],
        },
        {
          ...GOOGLE_MAPS,
          store: 'playstore',
          trackId: 'com.google.android.apps.maps',
          artistName: 'Google LLC',
          minimumOsVersion: '9',
          installsText: '10B+',
          minInstalls: 10000000000,
          platforms: ['Android'],
        },
        {
          ...GOOGLE_DRIVE,
          store: 'playstore',
          trackId: 'com.google.android.apps.docs',
          artistName: 'Google LLC',
          minimumOsVersion: '9',
          installsText: '5B+',
          minInstalls: 5000000000,
          platforms: ['Android'],
        },
        {
          ...GOOGLE_APP,
          store: 'playstore',
          trackId: 'com.google.android.googlequicksearchbox',
          artistName: 'Google LLC',
          minimumOsVersion: '9',
          installsText: '10B+',
          minInstalls: 10000000000,
          platforms: ['Android'],
        },
        {
          ...GOOGLE_CHROME,
          store: 'playstore',
          trackId: 'com.android.chrome',
          artistName: 'Google LLC',
          minimumOsVersion: '8.0',
          installsText: '10B+',
          minInstalls: 10000000000,
          platforms: ['Android'],
        },
        {
          ...GOOGLE_DOCS,
          store: 'playstore',
          trackId: 'com.google.android.apps.docs.editors.docs',
          artistName: 'Google LLC',
          minimumOsVersion: '9',
          installsText: '1B+',
          minInstalls: 1000000000,
          platforms: ['Android'],
        },
      ],
    },
  },
  {
    id: 'unified-claude',
    label: 'Unified: Claude (iOS + Android)',
    description:
      'Unified Cross-Platform Card — App Store (6473753684) + Google Play (com.anthropic.claude)',
    sampleApps: ['6473753684'],
    samplePlayApps: ['com.anthropic.claude'],
    sampleCardMode: 'unified',
    appStoreSummary: {
      store: 'appstore',
      developerName: 'Anthropic PBC',
      totalApps: 1,
      weightedRating: CLAUDE.weightedRating,
      totalRatings: CLAUDE.totalRatings,
      topGenre: CLAUDE.primaryGenreName,
      platforms: CLAUDE.platforms,
      sinceYear: CLAUDE.releaseYear,
      countriesQueried: ['us'],
      apps: [CLAUDE],
    },
    playStoreSummary: {
      store: 'playstore',
      developerName: 'Anthropic PBC',
      totalApps: 1,
      weightedRating: 4.6,
      totalRatings: 985212,
      totalInstalls: 50000000,
      topGenre: 'Productivity',
      platforms: ['Android'],
      sinceYear: 2024,
      countriesQueried: ['us'],
      apps: [
        {
          store: 'playstore',
          trackId: 'com.anthropic.claude',
          trackName: 'Claude by Anthropic',
          artistName: 'Anthropic PBC',
          primaryGenreName: 'Productivity',
          artworkUrl100:
            'https://play-lh.googleusercontent.com/YeFCFSW5LkBVdsEAL_fjzxDxTbhKz31j1uZUfDbSaCeM0t4Bi3SqyHTWzWsUsZnbwjofXhYajitG_gr2_B2xil8=s200-rp',
          version: '1.261207.19',
          minimumOsVersion: '8.0',
          releaseYear: 2024,
          weightedRating: 4.6,
          totalRatings: 985212,
          installsText: '50M+',
          minInstalls: 50000000,
          platforms: ['Android'],
          countriesFound: ['us'],
        },
      ],
    },
    summary: {
      store: 'unified',
      developerName: 'Anthropic PBC',
      totalApps: 1,
      weightedRating: 4.6,
      totalRatings: CLAUDE.totalRatings + 985212,
      topGenre: 'Productivity',
      platforms: ['iPhone', 'iPad', 'Android'],
      sinceYear: 2024,
      countriesQueried: ['us'],
      storeCounts: { appStore: 1, playStore: 1, matched: 1 },
      apps: [
        {
          ...CLAUDE,
          store: 'unified',
          trackId: 'unified:6473753684:com.anthropic.claude',
          weightedRating: 4.6,
          totalRatings: CLAUDE.totalRatings + 985212,
          platforms: ['iPhone', 'iPad', 'Android'],
          storeMetrics: {
            appStore: {
              rating: CLAUDE.weightedRating,
              ratings: CLAUDE.totalRatings,
              version: CLAUDE.version,
              minimumOsVersion: CLAUDE.minimumOsVersion,
            },
            playStore: {
              rating: 4.6,
              ratings: 985212,
              version: '1.261207.19',
              minimumOsVersion: '8.0',
              installsText: '50M+',
            },
          },
        },
      ],
    },
  },
]

function formatPackageDisplayName(pkg: string): string {
  const parts = pkg.split('.').filter(Boolean)
  const tail = parts[parts.length - 1]
  const picked =
    !tail || tail === 'android' || tail === 'app' ? (parts[parts.length - 2] ?? pkg) : tail
  return picked
    .split(/[_-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

/**
 * Builds a zero-server layout preview summary when the user enters custom Google Play URLs/IDs
 * (since play.google.com blocks browser CORS; live stats are fetched in GitHub Actions).
 */
export function buildPlayStorePreviewSummary(params: {
  playDeveloper?: string
  playApps: string[]
  playCountry: string
}): PortfolioSummary {
  const country = params.playCountry.toLowerCase() || 'us'
  const devLabel =
    params.playDeveloper && !/^\d{6,25}$/.test(params.playDeveloper)
      ? params.playDeveloper
      : 'Google Play Developer'

  if (params.playApps.length > 0 && !params.playDeveloper) {
    const apps = params.playApps.slice(0, 6).map((pkg, idx) => ({
      store: 'playstore' as const,
      trackId: pkg,
      trackName: formatPackageDisplayName(pkg),
      artistName: devLabel,
      primaryGenreName: 'Productivity',
      artworkUrl100: '',
      version: '1.0.0',
      minimumOsVersion: '10',
      releaseYear: 2024,
      weightedRating: 4.8,
      totalRatings: 1200 + idx * 350,
      installsText: '100K+',
      minInstalls: 100000,
      platforms: ['Android' as const],
      countriesFound: [country],
    }))

    return {
      store: 'playstore',
      developerName: devLabel,
      totalApps: params.playApps.length,
      weightedRating: 4.8,
      totalRatings: apps.reduce((sum, a) => sum + a.totalRatings, 0),
      totalInstalls: apps.reduce((sum, a) => sum + a.minInstalls, 0),
      topGenre: 'Productivity',
      platforms: ['Android'],
      sinceYear: 2024,
      countriesQueried: [country],
      apps,
    }
  }

  // Developer page (or hybrid): show a representative 3+ app dock preview with the user's country & developer label
  const baseDock = SAMPLE_PRESETS.find(p => p.id === 'play-dock')?.summary
  if (baseDock) {
    return {
      ...baseDock,
      developerName:
        params.playDeveloper && !/^\d{6,25}$/.test(params.playDeveloper)
          ? params.playDeveloper
          : baseDock.developerName,
      countriesQueried: [country],
    }
  }

  return {
    store: 'playstore',
    developerName: devLabel,
    totalApps: 1,
    weightedRating: 4.7,
    totalRatings: 1200,
    totalInstalls: 100000,
    topGenre: 'Apps',
    platforms: ['Android'],
    sinceYear: 2024,
    countriesQueried: [country],
    apps: [],
  }
}

export const SAMPLE_OSS_CONTRIBUTIONS = {
  username: 'alexkim',
  totalRepos: 12,
  totalMergedPRs: 28,
  source: 'graphql' as const,
  repos: [
    {
      nameWithOwner: 'facebook/react',
      owner: 'facebook',
      name: 'react',
      stars: 234000,
      mergedPRs: 3,
      language: 'JavaScript',
      languageColor: '#f1e05a',
      ownerAvatarUrl: 'https://avatars.githubusercontent.com/u/69631?s=96&v=4',
    },
    {
      nameWithOwner: 'vercel/next.js',
      owner: 'vercel',
      name: 'next.js',
      stars: 131000,
      mergedPRs: 5,
      language: 'TypeScript',
      languageColor: '#3178c6',
      ownerAvatarUrl: 'https://github.com/vercel.png?size=96',
    },
    {
      nameWithOwner: 'tailwindlabs/tailwindcss',
      owner: 'tailwindlabs',
      name: 'tailwindcss',
      stars: 86500,
      mergedPRs: 4,
      language: 'Rust',
      languageColor: '#dea584',
      ownerAvatarUrl: 'https://github.com/tailwindlabs.png?size=96',
    },
    {
      nameWithOwner: 'vitejs/vite',
      owner: 'vitejs',
      name: 'vite',
      stars: 72100,
      mergedPRs: 7,
      language: 'TypeScript',
      languageColor: '#3178c6',
      ownerAvatarUrl: 'https://github.com/vitejs.png?size=96',
    },
  ],
}

export const SAMPLE_GITHUB_STATS: GitHubStatsSummary = {
  username: 'alexkim',
  name: 'Alex Kim',
  totalStars: 1284,
  totalCommits: 942,
  totalPRs: 168,
  totalIssues: 74,
  totalContributions: 1184,
  publicRepos: 42,
  followers: 318,
  sinceYear: 2020,
  topLanguages: [
    { name: 'TypeScript', color: '#3178c6', percentage: 44 },
    { name: 'Swift', color: '#f05138', percentage: 31 },
    { name: 'Kotlin', color: '#a97bff', percentage: 16 },
    { name: 'Go', color: '#00add8', percentage: 9 },
  ],
  source: 'graphql',
}
