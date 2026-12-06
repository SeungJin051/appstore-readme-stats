import type { PortfolioSummary } from '@/services/itunes/aggregator'

export interface SamplePreset {
  id: string
  label: string
  description: string
  summary: PortfolioSummary
}

const CLAUDE = {
  trackId: 6473753684,
  trackName: 'Claude by Anthropic',
  artistName: 'Anthropic PBC',
  primaryGenreName: 'Productivity',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/f2/cb/db/f2cbdb69-e940-3a5b-8d08-9316b8b454f7/AppIcon-0-0-1x_U007epad-0-0-0-1-0-85-220.png/100x100bb.jpg',
  version: '1.261202.19',
  minimumOsVersion: '18.0',
  releaseYear: 2024,
  weightedRating: 4.7,
  totalRatings: 352342,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const CHATGPT = {
  trackId: 6448311069,
  trackName: 'ChatGPT',
  artistName: 'OpenAI OpCo, LLC',
  primaryGenreName: 'Productivity',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a6/8c/a1/a68ca110-de41-87b1-6257-82370719a85f/AppIcon-0-0-1x_U007epad-0-0-0-1-0-0-85-220.png/100x100bb.jpg',
  version: '1.2026.328',
  minimumOsVersion: '18.0',
  releaseYear: 2023,
  weightedRating: 4.8,
  totalRatings: 12871017,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const X_APP = {
  trackId: 333903271,
  trackName: 'X',
  artistName: 'X Corp.',
  primaryGenreName: 'News',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/73/17/54/731754a1-ab0b-31ef-9392-488629137bd1/ProductionAppIcon-0-0-1x_U007emarketing-0-8-0-0-0-85-220.png/100x100bb.jpg',
  version: '12.49',
  minimumOsVersion: '15.4',
  releaseYear: 2009,
  weightedRating: 4.6,
  totalRatings: 11250692,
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

const NOTION = {
  trackId: 1232780281,
  trackName: 'Notion: Notes, Tasks, AI',
  artistName: 'Notion Labs, Incorporated',
  primaryGenreName: 'Productivity',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/aa/6e/5f/aa6e5f33-ae8b-f79d-d303-0dee7956326e/AppIconProd-0-0-1x_U007epad-0-0-0-1-0-0-85-220.png/100x100bb.jpg',
  version: '1.7.358',
  minimumOsVersion: '18.0',
  releaseYear: 2017,
  weightedRating: 4.8,
  totalRatings: 90859,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const FIGMA = {
  trackId: 1152747299,
  trackName: 'Figma',
  artistName: 'Figma Inc.',
  primaryGenreName: 'Graphics & Design',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/68/fc/78/68fc7878-6b91-dae1-3ce5-8323d0ed4689/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/100x100bb.jpg',
  version: '26.46.0',
  minimumOsVersion: '18.0',
  releaseYear: 2016,
  weightedRating: 4.6,
  totalRatings: 21245,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

const SPOTIFY = {
  trackId: 324684580,
  trackName: 'Spotify: Music and Podcasts',
  artistName: 'Spotify',
  primaryGenreName: 'Music',
  artworkUrl100:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/64/cd/17/64cd17f1-38e2-34d0-4c84-2237462a742c/AppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/100x100bb.jpg',
  version: '9.2.6',
  minimumOsVersion: '16.1',
  releaseYear: 2011,
  weightedRating: 4.8,
  totalRatings: 43519042,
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
  totalRatings: 533016,
  platforms: ['iPhone', 'iPad'] as ['iPhone', 'iPad'],
  countriesFound: ['us'],
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'portfolio-dock',
    label: 'Portfolio Dock (8 Apps)',
    description: 'Mode B — Claude, ChatGPT, X, GitHub, Notion, Figma +2 more',
    summary: {
      developerName: 'AI & Dev Showcase',
      totalApps: 8,
      weightedRating: 4.8,
      totalRatings: 68679229,
      topGenre: 'Productivity',
      platforms: ['iPhone', 'iPad'],
      sinceYear: 2009,
      countriesQueried: ['us', 'kr'],
      apps: [CLAUDE, CHATGPT, X_APP, GITHUB, NOTION, FIGMA, PERPLEXITY, SPOTIFY],
    },
  },
  {
    id: 'single-spotlight',
    label: 'Single App (Claude)',
    description: 'Mode A (1 App) — Claude by Anthropic App Store product sheet',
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
    label: 'Two-App (ChatGPT & X)',
    description: 'Mode A (2 Apps) — ChatGPT and X side-by-side split layout',
    summary: {
      developerName: 'Featured Apps',
      totalApps: 2,
      weightedRating: 4.7,
      totalRatings: CHATGPT.totalRatings + X_APP.totalRatings,
      topGenre: 'Productivity',
      platforms: ['iPhone', 'iPad'],
      sinceYear: 2009,
      countriesQueried: ['us'],
      apps: [CHATGPT, X_APP],
    },
  },
  {
    id: 'cold-start',
    label: 'Cold-Start (< 5 Reviews)',
    description: 'Smart Cold-Start Defense — GitHub early release preview with engineering stats',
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
]
