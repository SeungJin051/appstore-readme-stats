import { useEffect, useMemo, useState } from 'react'
import { renderCard } from '@/card/renderCard'
import { renderGitHubStatsCard } from '@/card/renderGitHubStats'
import { renderMediaCard } from '@/card/renderMediaCard'
import { renderProfileHeaderCard } from '@/card/renderProfileHeader'
import { renderTechStackCard } from '@/card/renderTechStack'
import { renderWebProjectCard } from '@/card/renderWebProjectCard'
import { fetchGitHubStatsViaRest, type GitHubStatsSummary } from '@/services/github/fetcher'
import {
  GITHUB_HIDE_OPTIONS,
  normalizeGitHubHandle,
  type GitHubHideOption,
} from '@/services/github/schema'
import { recomputeSummaryFromApps } from '@/services/itunes/aggregator'
import { HIDE_OPTIONS, MAX_EXCLUDE_APPS_INPUT, type HideOption } from '@/services/itunes/schema'
import { parseMediaItems, type MediaSlideInput } from '@/services/media/schema'
import { buildTechStackData } from '@/services/profile/schema'
import { resolveStoreKind, type PortfolioSummary } from '@/services/types'
import {
  CARD_MODES,
  mergePortfoliosToUnified,
  parseAppPairs,
  type AppPair,
  type CardMode,
} from '@/services/unified/merger'
import {
  extractDisplayDomain,
  parseWebProjectItems,
  type WebProjectInputItem,
  type WebProjectLayout,
} from '@/services/web/schema'
import { isValidBranchName } from '@/shared/branch'
import { parseStoreInput } from '@/shared/urlParser'
import { getThemeAppearance, getThemeLabel, THEME_NAMES, THEMES, type ThemeName } from '@/themes'
import { PLAYGROUND_COPY, type PlaygroundLang } from './i18n'
import { lookupPortfolioInBrowser } from './liveLookup'
import { buildPlayStorePreviewSummary, SAMPLE_PRESETS } from './presets'
import {
  buildGitHubQuickLinks,
  generateReadmeMarkdownSnippet,
  generateReadmePictureSnippet,
  generateSideBySideSnippet,
  generateWorkflowYaml,
  isValidGitHubUsername,
  REPO_URL,
  resolveAppLinkEntries,
  type CardLinkTarget,
} from './snippets'

const POPULAR_COUNTRIES = ['us', 'kr', 'jp', 'gb', 'de', 'ca'] as const
const POPULAR_PLAY_LANGS = ['en', 'ko', 'ja', 'de', 'fr', 'es'] as const

const STACK_PRESETS = {
  mobile: 'Mobile: Swift, SwiftUI, Kotlin, Flutter | Web: TypeScript, React | Cloud: Docker, AWS',
  web: 'Frontend: TypeScript, React, Next.js, Tailwind | Backend: Node.js, PostgreSQL | Infra: Docker, Vercel',
  backend:
    'Languages: Go, Python, Rust, TypeScript | Data: PostgreSQL, Redis | Infra: Kubernetes, AWS',
} as const

const MEDIA_PRESETS = {
  single:
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=960&q=80 :: Workspace :: Late-night Swift & TypeScript sessions.',
  carousel: [
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=960&q=80 :: Desk Setup :: Minimal studio setup for iOS and web work.',
    'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=960&q=80 :: Mobile Craft :: Native interfaces tested on real iPhone hardware.',
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=960&q=80 :: Open Source :: Zero-server developer tools built in TypeScript.',
  ].join('\n'),
} as const

const WEB_PRESETS = {
  dual: [
    'https://canvas.studio :: Canvas Studio :: Real-time design & prototyping workspace built with WebGPU and TypeScript. :: https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=960&q=80',
    'https://pulse.metrics.dev :: Pulse Analytics :: Privacy-first web analytics with sub-50ms edge queries and zero cookies. :: https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=960&q=80',
  ].join('\n'),
  wide: 'https://canvas.studio :: Canvas Studio — Spatial Design for the Web :: Build interactive prototypes, design tokens, and production React components in one zero-latency browser canvas. :: https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=960&q=80',
} as const

const SAMPLE_GITHUB_STATS: GitHubStatsSummary = {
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

type BackdropMode = 'light' | 'dark'
type ReadmeTab = 'markdown' | 'picture' | 'side-by-side'

function applyColdStartSimulation(
  summary: PortfolioSummary,
  simulateColdStart: boolean
): PortfolioSummary {
  if (!simulateColdStart) {
    return summary
  }
  return {
    ...summary,
    totalRatings: 2,
    weightedRating: 0,
    apps: summary.apps.map(app => ({ ...app, totalRatings: 1, weightedRating: 0 })),
  }
}

export function App() {
  const [lang, setLang] = useState<PlaygroundLang>('en')

  // Apple Bento README Kit module toggles
  const [includeHeader, setIncludeHeader] = useState(true)
  const [includeGitHubStats, setIncludeGitHubStats] = useState(true)
  const [includeTechStack, setIncludeTechStack] = useState(true)
  const [includeMedia, setIncludeMedia] = useState(false)
  const [includeWebProjects, setIncludeWebProjects] = useState(false)
  const [includeStoreCards, setIncludeStoreCards] = useState(true)

  // Profile Header fields
  const [profileName, setProfileName] = useState('Alex Kim')
  const [profileRole, setProfileRole] = useState('Full-Stack & Mobile Engineer')
  const [profileBio, setProfileBio] = useState('iOS apps and open-source developer tools.')
  const [profileStatus, setProfileStatus] = useState('Seoul, KR')
  const [profileAvatar, setProfileAvatar] = useState(false)

  // GitHub Stats fields
  const [githubIncludePrivate, setGithubIncludePrivate] = useState(false)
  const [githubTitle, setGithubTitle] = useState('')
  const [githubHide, setGithubHide] = useState<GitHubHideOption[]>([])
  const [githubLookupState, setGithubLookupState] = useState<{
    username: string
    status: 'loaded' | 'error'
    stats: GitHubStatsSummary | null
  } | null>(null)

  // Tech Stack fields
  const [techStackInput, setTechStackInput] = useState<string>(STACK_PRESETS.mobile)
  const [stackTitle, setStackTitle] = useState('')
  const [stackSubtitle, setStackSubtitle] = useState('')

  // Photo / Carousel fields
  const [mediaItemsInput, setMediaItemsInput] = useState<string>(MEDIA_PRESETS.carousel)
  const [mediaLayout, setMediaLayout] = useState<'card' | 'wide'>('wide')
  const [mediaInterval, setMediaInterval] = useState<number>(4)

  // Web Projects (Apple OG Share Cards) fields
  const [webProjectsInput, setWebProjectsInput] = useState<string>(WEB_PRESETS.dual)
  const [webLayout, setWebLayout] = useState<WebProjectLayout>('card')

  const [urlInput, setUrlInput] = useState('')
  const [excludeInput, setExcludeInput] = useState('')
  const [githubUsername, setGithubUsername] = useState('')
  const [targetBranch, setTargetBranch] = useState('appstore-stats')
  const [customTitle, setCustomTitle] = useState('')
  const [selectedTheme, setSelectedTheme] = useState<ThemeName>('auto')
  const [backdrop, setBackdrop] = useState<BackdropMode>('light')
  const [hideOptions, setHideOptions] = useState<HideOption[]>([])
  const [manualCountries, setManualCountries] = useState<string[]>(['us'])
  const [dismissedUrlCountries, setDismissedUrlCountries] = useState<string[]>([])
  const [customCountryInput, setCustomCountryInput] = useState('')
  const [manualPlayCountry, setManualPlayCountry] = useState<string | null>(null)
  const [manualPlayLang, setManualPlayLang] = useState<string | null>(null)
  const [showDownloads, setShowDownloads] = useState(false)
  const [cardMode, setCardMode] = useState<CardMode>('unified')
  const [pairAppsInput, setPairAppsInput] = useState('')
  const [simulateColdStart, setSimulateColdStart] = useState(false)
  const [activePresetId, setActivePresetId] = useState<string>(
    SAMPLE_PRESETS[0]?.id ?? 'portfolio-dock'
  )
  const [readmeTab, setReadmeTab] = useState<ReadmeTab>('markdown')
  const [cardLinkTarget, setCardLinkTarget] = useState<CardLinkTarget>('repo')
  const [includeAppLinks, setIncludeAppLinks] = useState(false)
  const [appCountryOverrides, setAppCountryOverrides] = useState<Record<string, string>>({})

  // Keyed async lookup state so setState is never called synchronously inside useEffect
  const [lookupState, setLookupState] = useState<{
    key: string
    status: 'loaded' | 'error'
    summary: PortfolioSummary | null
    error: string
  } | null>(null)

  const [toastMessage, setToastMessage] = useState<string | null>(null)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const t = PLAYGROUND_COPY[lang]
  const parsedInput = useMemo(() => parseStoreInput(urlInput), [urlInput])
  const parsedExcludeResult = useMemo(
    () => parseStoreInput(excludeInput, { maxApps: MAX_EXCLUDE_APPS_INPUT }),
    [excludeInput]
  )
  const parsedExcluded = parsedExcludeResult.apps
  const parsedPlayExcluded = parsedExcludeResult.playApps
  const parsedPairAppsState = useMemo<{ pairs: AppPair[]; error: string | null }>(() => {
    if (!pairAppsInput.trim()) return { pairs: [], error: null }
    try {
      return { pairs: parseAppPairs(pairAppsInput), error: null }
    } catch (err) {
      return {
        pairs: [],
        error: err instanceof Error ? err.message : 'Invalid pair_apps format',
      }
    }
  }, [pairAppsInput])
  const hasInvalidUsername =
    githubUsername.trim().length > 0 && !isValidGitHubUsername(githubUsername)
  const hasInvalidBranch = targetBranch.trim().length > 0 && !isValidBranchName(targetBranch)

  const effectiveCountries = useMemo(() => {
    const activeUrlCountries = parsedInput.countries.filter(c => !dismissedUrlCountries.includes(c))
    const merged: string[] = []
    for (const c of [...activeUrlCountries, ...manualCountries]) {
      const normalized = c.toLowerCase()
      if (/^[a-z]{2}$/.test(normalized) && !merged.includes(normalized) && merged.length < 5) {
        merged.push(normalized)
      }
    }
    return merged.length > 0 ? merged : ['us']
  }, [parsedInput.countries, dismissedUrlCountries, manualCountries])

  const displayedCountries = useMemo(() => {
    const list: string[] = [...POPULAR_COUNTRIES]
    for (const code of effectiveCountries) {
      if (!list.includes(code)) {
        list.push(code)
      }
    }
    return list
  }, [effectiveCountries])

  const effectivePlayCountry = manualPlayCountry ?? parsedInput.playCountry ?? 'us'
  const effectivePlayLang = manualPlayLang ?? parsedInput.playLang ?? 'en'

  const hasValidLiveIds = Boolean(parsedInput.artistId) || parsedInput.apps.length > 0
  const hasValidPlayIds = Boolean(parsedInput.playDeveloper) || parsedInput.playApps.length > 0
  const hasAnyExplicitInput = hasValidLiveIds || hasValidPlayIds

  const lookupKey = useMemo(
    () =>
      hasValidLiveIds
        ? JSON.stringify({
            artistId: parsedInput.artistId ?? '',
            apps: parsedInput.apps,
            countries: effectiveCountries,
          })
        : '',
    [hasValidLiveIds, parsedInput.artistId, parsedInput.apps, effectiveCountries]
  )

  useEffect(() => {
    if (!lookupKey) return

    let cancelled = false
    const timer = window.setTimeout(() => {
      lookupPortfolioInBrowser({
        artistId: parsedInput.artistId,
        apps: parsedInput.apps,
        countries: effectiveCountries,
      })
        .then(summary => {
          if (cancelled) return
          setLookupState({ key: lookupKey, status: 'loaded', summary, error: '' })
        })
        .catch(err => {
          if (cancelled) return
          setLookupState({
            key: lookupKey,
            status: 'error',
            summary: null,
            error: err instanceof Error ? err.message : 'Live lookup failed',
          })
        })
    }, 350)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [lookupKey, parsedInput.artistId, parsedInput.apps, effectiveCountries])

  const activeLookup = lookupKey && lookupState?.key === lookupKey ? lookupState : null
  const lookupStatus: 'idle' | 'loading' | 'loaded' | 'error' = !lookupKey
    ? 'idle'
    : activeLookup
      ? activeLookup.status
      : 'loading'
  const liveSummary = activeLookup?.summary ?? null
  const lookupError = activeLookup?.error ?? ''

  const activePreset = useMemo(
    () => SAMPLE_PRESETS.find(p => p.id === activePresetId) ?? SAMPLE_PRESETS[0]!,
    [activePresetId]
  )
  const presetStore = resolveStoreKind(activePreset.summary.store)

  const showAppStoreSection = hasAnyExplicitInput ? hasValidLiveIds : presetStore !== 'playstore'
  const showPlayStoreSection = hasAnyExplicitInput ? hasValidPlayIds : presetStore !== 'appstore'
  const showDualStoreOptions = showAppStoreSection && showPlayStoreSection

  const appStorePreviewSummary = useMemo<PortfolioSummary | null>(() => {
    if (!showAppStoreSection) return null
    const rawBase =
      hasValidLiveIds && liveSummary
        ? liveSummary
        : presetStore === 'unified' && activePreset.appStoreSummary
          ? activePreset.appStoreSummary
          : presetStore === 'appstore'
            ? activePreset.summary
            : SAMPLE_PRESETS[0]!.summary
    const excludedSet = new Set(parsedExcluded)
    const filteredApps =
      excludedSet.size > 0
        ? rawBase.apps.filter(app => !excludedSet.has(String(app.trackId)))
        : rawBase.apps

    const base: PortfolioSummary =
      filteredApps.length === rawBase.apps.length
        ? rawBase
        : recomputeSummaryFromApps(filteredApps, rawBase)

    return applyColdStartSimulation(base, simulateColdStart)
  }, [
    showAppStoreSection,
    hasValidLiveIds,
    liveSummary,
    presetStore,
    activePreset.appStoreSummary,
    activePreset.summary,
    parsedExcluded,
    simulateColdStart,
  ])

  const playStorePreviewSummary = useMemo<PortfolioSummary | null>(() => {
    if (!showPlayStoreSection) return null
    const presetPlayBase =
      presetStore === 'unified' && activePreset.playStoreSummary
        ? activePreset.playStoreSummary
        : activePreset.summary
    const rawBase = hasValidPlayIds
      ? buildPlayStorePreviewSummary({
          playDeveloper: parsedInput.playDeveloper,
          playApps: parsedInput.playApps,
          playCountry: effectivePlayCountry,
        })
      : {
          ...presetPlayBase,
          countriesQueried: [effectivePlayCountry],
        }

    const excludedSet = new Set(parsedPlayExcluded)
    const filteredApps =
      excludedSet.size > 0
        ? rawBase.apps.filter(app => !excludedSet.has(String(app.trackId)))
        : rawBase.apps

    const base: PortfolioSummary =
      filteredApps.length === rawBase.apps.length
        ? rawBase
        : recomputeSummaryFromApps(filteredApps, rawBase)

    return applyColdStartSimulation(base, simulateColdStart)
  }, [
    showPlayStoreSection,
    presetStore,
    activePreset.playStoreSummary,
    activePreset.summary,
    hasValidPlayIds,
    parsedInput.playDeveloper,
    parsedInput.playApps,
    effectivePlayCountry,
    parsedPlayExcluded,
    simulateColdStart,
  ])

  const unifiedPreviewSummary = useMemo<PortfolioSummary | null>(() => {
    if (!showDualStoreOptions || !appStorePreviewSummary || !playStorePreviewSummary) {
      return null
    }
    return mergePortfoliosToUnified(appStorePreviewSummary, playStorePreviewSummary, {
      pairs: parsedPairAppsState.pairs,
    })
  }, [
    showDualStoreOptions,
    appStorePreviewSummary,
    playStorePreviewSummary,
    parsedPairAppsState.pairs,
  ])

  const primaryPreviewSummary =
    (showDualStoreOptions && cardMode !== 'separate' ? unifiedPreviewSummary : null) ??
    appStorePreviewSummary ??
    playStorePreviewSummary ??
    activePreset.summary

  // For live preview of adaptive themes (`auto`, `transparent`), reflect the selected Light/Dark README preview surface directly
  const appStorePreviewSvg = useMemo(
    () =>
      appStorePreviewSummary
        ? renderCard(appStorePreviewSummary, {
            theme: selectedTheme,
            colorScheme: backdrop,
            title: customTitle.trim() || undefined,
            hide: hideOptions,
            allowExternalIcons: true,
          })
        : null,
    [appStorePreviewSummary, selectedTheme, backdrop, customTitle, hideOptions]
  )

  const playStorePreviewSvg = useMemo(
    () =>
      playStorePreviewSummary
        ? renderCard(playStorePreviewSummary, {
            theme: selectedTheme,
            colorScheme: backdrop,
            title: customTitle.trim() || undefined,
            hide: hideOptions,
            showDownloads,
            allowExternalIcons: true,
          })
        : null,
    [playStorePreviewSummary, selectedTheme, backdrop, customTitle, hideOptions, showDownloads]
  )

  const unifiedPreviewSvg = useMemo(
    () =>
      unifiedPreviewSummary
        ? renderCard(unifiedPreviewSummary, {
            theme: selectedTheme,
            colorScheme: backdrop,
            title: customTitle.trim() || undefined,
            hide: hideOptions,
            showDownloads: false,
            allowExternalIcons: true,
          })
        : null,
    [unifiedPreviewSummary, selectedTheme, backdrop, customTitle, hideOptions]
  )

  // Live public GitHub REST preview when user enters a valid GitHub handle
  const normalizedGithubHandle = useMemo(() => {
    if (!githubUsername.trim() || !isValidGitHubUsername(githubUsername)) return ''
    return normalizeGitHubHandle(githubUsername) ?? ''
  }, [githubUsername])

  const shouldFetchGitHub = Boolean(
    normalizedGithubHandle && (includeGitHubStats || (includeHeader && profileAvatar))
  )

  useEffect(() => {
    if (!shouldFetchGitHub) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      fetchGitHubStatsViaRest(normalizedGithubHandle)
        .then(stats => {
          if (cancelled) return
          setGithubLookupState({ username: normalizedGithubHandle, status: 'loaded', stats })
        })
        .catch(() => {
          if (cancelled) return
          setGithubLookupState({
            username: normalizedGithubHandle,
            status: 'error',
            stats: null,
          })
        })
    }, 350)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [shouldFetchGitHub, normalizedGithubHandle])

  const activeGithubLookup =
    shouldFetchGitHub && githubLookupState?.username === normalizedGithubHandle
      ? githubLookupState
      : null
  const githubLookupStatus: 'idle' | 'loading' | 'loaded' | 'error' = !shouldFetchGitHub
    ? 'idle'
    : activeGithubLookup
      ? activeGithubLookup.status
      : 'loading'
  const liveGithubStats = activeGithubLookup?.stats ?? null

  const effectiveGithubStats = useMemo<GitHubStatsSummary>(() => {
    if (liveGithubStats) return liveGithubStats
    if (normalizedGithubHandle) {
      return {
        ...SAMPLE_GITHUB_STATS,
        username: normalizedGithubHandle,
        name: profileName.trim() || normalizedGithubHandle,
      }
    }
    return SAMPLE_GITHUB_STATS
  }, [liveGithubStats, normalizedGithubHandle, profileName])

  const headerPreviewSvg = useMemo(() => {
    if (!includeHeader) return null
    const avatarUrl =
      liveGithubStats?.avatarUrl ??
      (normalizedGithubHandle
        ? `https://github.com/${encodeURIComponent(normalizedGithubHandle)}.png?size=160`
        : undefined)
    return renderProfileHeaderCard(
      {
        name: profileName.trim() || liveGithubStats?.name || normalizedGithubHandle || 'Alex Kim',
        role: profileRole.trim() || undefined,
        bio: profileBio.trim() || undefined,
        status: profileStatus.trim() || undefined,
        handle: normalizedGithubHandle || 'alexkim',
        avatarUrl,
      },
      {
        theme: selectedTheme,
        colorScheme: backdrop,
        showAvatar: profileAvatar && Boolean(avatarUrl),
        allowExternalIcons: true,
      }
    )
  }, [
    includeHeader,
    profileName,
    profileRole,
    profileBio,
    profileStatus,
    profileAvatar,
    normalizedGithubHandle,
    liveGithubStats?.name,
    liveGithubStats?.avatarUrl,
    selectedTheme,
    backdrop,
  ])

  const githubPreviewSvg = useMemo(() => {
    if (!includeGitHubStats) return null
    return renderGitHubStatsCard(effectiveGithubStats, {
      theme: selectedTheme,
      colorScheme: backdrop,
      title: githubTitle.trim() || undefined,
      hide: githubHide,
    })
  }, [includeGitHubStats, effectiveGithubStats, selectedTheme, backdrop, githubTitle, githubHide])

  const techStackData = useMemo(
    () =>
      buildTechStackData({
        techStack: techStackInput,
        stackTitle: stackTitle.trim() || undefined,
        stackSubtitle: stackSubtitle.trim() || undefined,
      }),
    [techStackInput, stackTitle, stackSubtitle]
  )

  const techStackPreviewSvg = useMemo(() => {
    if (!includeTechStack || !techStackData) return null
    return renderTechStackCard(techStackData, {
      theme: selectedTheme,
      colorScheme: backdrop,
    })
  }, [includeTechStack, techStackData, selectedTheme, backdrop])

  const parsedMediaState = useMemo<{ slides: MediaSlideInput[]; invalid: boolean }>(() => {
    if (!mediaItemsInput.trim()) return { slides: [], invalid: false }
    try {
      return { slides: parseMediaItems(mediaItemsInput), invalid: false }
    } catch {
      return { slides: [], invalid: true }
    }
  }, [mediaItemsInput])

  const mediaPreviewSvg = useMemo(() => {
    if (!includeMedia || parsedMediaState.slides.length === 0) return null
    return renderMediaCard(
      {
        layout: mediaLayout,
        intervalSec: mediaInterval,
        slides: parsedMediaState.slides,
      },
      {
        theme: selectedTheme,
        colorScheme: backdrop,
        allowExternalIcons: true,
      }
    )
  }, [includeMedia, parsedMediaState.slides, mediaLayout, mediaInterval, selectedTheme, backdrop])

  const parsedWebState = useMemo<{ items: WebProjectInputItem[]; invalid: boolean }>(() => {
    if (!webProjectsInput.trim()) return { items: [], invalid: false }
    try {
      return { items: parseWebProjectItems(webProjectsInput), invalid: false }
    } catch {
      return { items: [], invalid: true }
    }
  }, [webProjectsInput])

  const webPreviewCards = useMemo(() => {
    if (!includeWebProjects || parsedWebState.items.length === 0) return []
    return parsedWebState.items.map((item, idx) => {
      const domain = extractDisplayDomain(item.url)
      return {
        id: `web-${idx + 1}`,
        url: item.url,
        svg: renderWebProjectCard(
          {
            url: item.url,
            domain,
            title: item.title || domain,
            description:
              item.description ??
              'Live OG title, description, preview image, and favicon are auto-fetched by GitHub Actions.',
            ogImageUrl: item.image && /^https:\/\//i.test(item.image) ? item.image : undefined,
            layout: webLayout,
          },
          {
            theme: selectedTheme,
            colorScheme: backdrop,
            allowExternalIcons: true,
          }
        ),
      }
    })
  }, [includeWebProjects, parsedWebState.items, webLayout, selectedTheme, backdrop])

  const showUnifiedCard =
    includeStoreCards &&
    showDualStoreOptions &&
    (cardMode === 'unified' || cardMode === 'both') &&
    Boolean(unifiedPreviewSvg)
  const showSeparateCards =
    includeStoreCards && (!showDualStoreOptions || cardMode === 'separate' || cardMode === 'both')

  const isWideMediaGallery = mediaLayout === 'wide'
  const isWideWebCards = webLayout === 'wide'

  const bentoGridCards = useMemo(() => {
    const cards: Array<{ id: string; svg: string }> = []
    if (githubPreviewSvg) {
      cards.push({ id: 'github', svg: githubPreviewSvg })
    }
    if (techStackPreviewSvg) {
      cards.push({ id: 'stack', svg: techStackPreviewSvg })
    }
    if (mediaPreviewSvg && !isWideMediaGallery) {
      cards.push({ id: 'media', svg: mediaPreviewSvg })
    }
    if (!isWideWebCards) {
      for (const wc of webPreviewCards) {
        cards.push({ id: wc.id, svg: wc.svg })
      }
    }
    if (showUnifiedCard && unifiedPreviewSvg) {
      cards.push({ id: 'unified', svg: unifiedPreviewSvg })
    }
    if (showSeparateCards && appStorePreviewSvg) {
      cards.push({ id: 'appstore', svg: appStorePreviewSvg })
    }
    if (showSeparateCards && playStorePreviewSvg) {
      cards.push({ id: 'playstore', svg: playStorePreviewSvg })
    }
    return cards
  }, [
    githubPreviewSvg,
    techStackPreviewSvg,
    mediaPreviewSvg,
    isWideMediaGallery,
    isWideWebCards,
    webPreviewCards,
    showUnifiedCard,
    unifiedPreviewSvg,
    showSeparateCards,
    appStorePreviewSvg,
    playStorePreviewSvg,
  ])

  const wideStageCards = useMemo(() => {
    const cards: Array<{ id: string; svg: string }> = []
    if (mediaPreviewSvg && isWideMediaGallery) {
      cards.push({ id: 'media-wide', svg: mediaPreviewSvg })
    }
    if (isWideWebCards) {
      for (const wc of webPreviewCards) {
        cards.push({ id: `${wc.id}-wide`, svg: wc.svg })
      }
    }
    return cards
  }, [mediaPreviewSvg, isWideMediaGallery, isWideWebCards, webPreviewCards])

  const isWideStage =
    Boolean(headerPreviewSvg) || wideStageCards.length > 0 || bentoGridCards.length >= 2
  const hasAnyActiveModule =
    Boolean(headerPreviewSvg) || wideStageCards.length > 0 || bentoGridCards.length > 0

  // Keep Step 1 YAML `themes:` always in sync with the chosen Step 3 embed mode
  const workflowThemes = useMemo<ThemeName[]>(() => {
    if (readmeTab === 'picture') {
      if (selectedTheme !== 'auto' && selectedTheme !== 'transparent') {
        if (getThemeAppearance(selectedTheme) === 'dark') {
          return ['apple-light', selectedTheme]
        }
        return [selectedTheme, 'github-dark']
      }
      return ['apple-light', 'github-dark']
    }
    return [selectedTheme]
  }, [readmeTab, selectedTheme])

  const activeAppCountryOverrides = useMemo(() => {
    const filtered: Record<string, string> = {}
    for (const [trackId, code] of Object.entries(appCountryOverrides)) {
      if (effectiveCountries.includes(code)) {
        filtered[trackId] = code
      }
    }
    return filtered
  }, [appCountryOverrides, effectiveCountries])

  const snippetConfig = useMemo(() => {
    const appStoreLinks =
      includeStoreCards &&
      showAppStoreSection &&
      appStorePreviewSummary &&
      (!hasValidLiveIds || Boolean(liveSummary))
        ? appStorePreviewSummary.apps.map(app => ({
            store: 'appstore' as const,
            trackId: app.trackId,
            trackName: app.trackName,
            country: activeAppCountryOverrides[String(app.trackId)],
            countriesFound: app.countriesFound,
          }))
        : []

    const playStoreLinks =
      includeStoreCards && showPlayStoreSection && playStorePreviewSummary && !hasValidPlayIds
        ? playStorePreviewSummary.apps.map(app => ({
            store: 'playstore' as const,
            trackId: app.trackId,
            trackName: app.trackName,
            countriesFound: app.countriesFound,
          }))
        : []

    return {
      githubUsername,
      includeStoreCards,
      includeHeader,
      profileName,
      profileRole,
      profileBio,
      profileStatus,
      profileAvatar,
      includeGitHubStats,
      githubIncludePrivate,
      githubTitle,
      githubHide,
      includeTechStack,
      techStack: techStackInput,
      stackTitle,
      stackSubtitle,
      includeMedia,
      mediaItems: mediaItemsInput,
      mediaLayout,
      mediaInterval,
      includeWebProjects,
      webProjects: webProjectsInput,
      webLayout,
      artistId: parsedInput.artistId,
      artistCountry: parsedInput.artistCountry,
      apps: parsedInput.apps,
      appCountries: {
        ...parsedInput.appCountries,
        ...activeAppCountryOverrides,
      },
      excludeApps: parsedExcluded,
      countries: effectiveCountries,
      playDeveloper: parsedInput.playDeveloper,
      playApps: parsedInput.playApps,
      playExcludeApps: parsedPlayExcluded,
      playCountry: effectivePlayCountry,
      playLang: effectivePlayLang,
      showDownloads,
      cardMode: showDualStoreOptions ? cardMode : ('separate' as const),
      pairApps: pairAppsInput,
      themes: workflowThemes,
      title: customTitle.trim() || undefined,
      hide: hideOptions,
      targetBranch,
      cardLinkTarget,
      includeAppLinks,
      sampleArtistId: hasAnyExplicitInput ? undefined : activePreset.sampleArtistId,
      sampleApps: hasAnyExplicitInput ? undefined : activePreset.sampleApps,
      samplePlayDeveloper: hasAnyExplicitInput ? undefined : activePreset.samplePlayDeveloper,
      samplePlayApps: hasAnyExplicitInput ? undefined : activePreset.samplePlayApps,
      sampleCardMode: hasAnyExplicitInput ? undefined : activePreset.sampleCardMode,
      appLinks: [...appStoreLinks, ...playStoreLinks],
    }
  }, [
    includeStoreCards,
    includeHeader,
    profileName,
    profileRole,
    profileBio,
    profileStatus,
    profileAvatar,
    includeGitHubStats,
    githubIncludePrivate,
    githubTitle,
    githubHide,
    includeTechStack,
    techStackInput,
    stackTitle,
    stackSubtitle,
    includeMedia,
    mediaItemsInput,
    mediaLayout,
    mediaInterval,
    includeWebProjects,
    webProjectsInput,
    webLayout,
    showAppStoreSection,
    showPlayStoreSection,
    showDualStoreOptions,
    appStorePreviewSummary,
    playStorePreviewSummary,
    hasValidLiveIds,
    hasValidPlayIds,
    hasAnyExplicitInput,
    liveSummary,
    githubUsername,
    parsedInput.artistId,
    parsedInput.artistCountry,
    parsedInput.apps,
    parsedInput.appCountries,
    parsedInput.playDeveloper,
    parsedInput.playApps,
    activeAppCountryOverrides,
    parsedExcluded,
    parsedPlayExcluded,
    effectiveCountries,
    effectivePlayCountry,
    effectivePlayLang,
    showDownloads,
    cardMode,
    pairAppsInput,
    workflowThemes,
    customTitle,
    hideOptions,
    targetBranch,
    cardLinkTarget,
    includeAppLinks,
    activePreset.sampleArtistId,
    activePreset.sampleApps,
    activePreset.samplePlayDeveloper,
    activePreset.samplePlayApps,
    activePreset.sampleCardMode,
  ])

  const previewAppLinks = useMemo(() => resolveAppLinkEntries(snippetConfig), [snippetConfig])
  const appStoreChipLinks = useMemo(
    () => previewAppLinks.filter(entry => entry.store === 'appstore'),
    [previewAppLinks]
  )

  const workflowYaml = useMemo(() => generateWorkflowYaml(snippetConfig), [snippetConfig])
  const quickLinks = useMemo(
    () => buildGitHubQuickLinks(githubUsername, workflowYaml),
    [githubUsername, workflowYaml]
  )
  const readmeHtml = useMemo(() => generateReadmePictureSnippet(snippetConfig), [snippetConfig])
  const readmeMd = useMemo(
    () => generateReadmeMarkdownSnippet(snippetConfig, selectedTheme),
    [snippetConfig, selectedTheme]
  )
  const readmeSideBySide = useMemo(
    () => generateSideBySideSnippet(snippetConfig, selectedTheme),
    [snippetConfig, selectedTheme]
  )

  const activeReadmeCode =
    readmeTab === 'picture' ? readmeHtml : readmeTab === 'markdown' ? readmeMd : readmeSideBySide

  const playDetectedParts = useMemo(() => {
    const parts: string[] = []
    if (parsedInput.playDeveloper) {
      parts.push(`dev: ${parsedInput.playDeveloper}`)
    }
    if (parsedInput.playApps.length > 0) {
      parts.push(
        `${parsedInput.playApps.length} ${parsedInput.playApps.length === 1 ? 'package' : 'packages'}`
      )
    }
    return parts
  }, [parsedInput.playDeveloper, parsedInput.playApps.length])

  function handleSelectTheme(theme: ThemeName) {
    setSelectedTheme(theme)
    const appearance = getThemeAppearance(theme)
    if (appearance === 'dark') {
      setBackdrop('dark')
    } else if (appearance === 'light') {
      setBackdrop('light')
    }
  }

  function toggleHideOption(opt: HideOption) {
    setHideOptions(prev =>
      prev.includes(opt) ? prev.filter(item => item !== opt) : [...prev, opt]
    )
  }

  function toggleGithubHide(opt: GitHubHideOption) {
    setGithubHide(prev => (prev.includes(opt) ? prev.filter(item => item !== opt) : [...prev, opt]))
  }

  function applyKitPreset(mode: 'all-dev' | 'mobile-kit' | 'store-only') {
    if (mode === 'all-dev') {
      setIncludeHeader(true)
      setIncludeGitHubStats(true)
      setIncludeTechStack(true)
      setIncludeWebProjects(true)
      setIncludeStoreCards(false)
      setTechStackInput(STACK_PRESETS.web)
      return
    }
    if (mode === 'mobile-kit') {
      setIncludeHeader(true)
      setIncludeGitHubStats(true)
      setIncludeTechStack(true)
      setIncludeWebProjects(false)
      setIncludeStoreCards(true)
      setTechStackInput(STACK_PRESETS.mobile)
      return
    }
    setIncludeHeader(false)
    setIncludeGitHubStats(false)
    setIncludeTechStack(false)
    setIncludeWebProjects(false)
    setIncludeMedia(false)
    setIncludeStoreCards(true)
  }

  function toggleCountry(code: string) {
    const normalized = code.toLowerCase()
    const isCurrentlyActive = effectiveCountries.includes(normalized)

    if (isCurrentlyActive) {
      if (effectiveCountries.length <= 1) return
      setManualCountries(prev => prev.filter(c => c !== normalized))
      if (parsedInput.countries.includes(normalized)) {
        setDismissedUrlCountries(prev => (prev.includes(normalized) ? prev : [...prev, normalized]))
      }
      return
    }

    if (effectiveCountries.length >= 5) return
    setDismissedUrlCountries(prev => prev.filter(c => c !== normalized))
    setManualCountries(prev => (prev.includes(normalized) ? prev : [...prev, normalized]))
  }

  function handleAddCustomCountry() {
    const normalized = customCountryInput.trim().toLowerCase()
    if (!/^[a-z]{2}$/.test(normalized)) return
    if (!effectiveCountries.includes(normalized) && effectiveCountries.length < 5) {
      setDismissedUrlCountries(prev => prev.filter(c => c !== normalized))
      setManualCountries(prev => (prev.includes(normalized) ? prev : [...prev, normalized]))
    }
    setCustomCountryInput('')
  }

  function showToast(msg: string) {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage(current => (current === msg ? null : current))
    }, 4200)
  }

  async function copyToClipboard(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text)
      showToast(`${label} ${t.copiedSuffix}`)
    } catch {
      showToast(t.copyFailed)
    }
  }

  function handleJumpToSetup() {
    const installSection = document.getElementById('install')
    installSection?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => {
      document.getElementById('copy-workflow')?.focus({ preventScroll: true })
    }, 350)
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Global Nav — ultra-thin pure black (#000000, 44px) */}
      <nav className="apple-global-nav" aria-label="Global">
        <div className="mx-auto max-w-[980px] h-full px-4 sm:px-5 flex items-center justify-between gap-2">
          <a
            href="#hero"
            className="inline-flex items-center gap-2 text-white no-underline font-semibold whitespace-nowrap shrink-0"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M 17.92,1 L 46.08,1 C 57.3,1 63,6.7 63,17.92 L 63,46.08 C 63,57.3 57.3,63 46.08,63 L 17.92,63 C 6.7,63 1,57.3 1,46.08 L 1,17.92 C 1,6.7 6.7,1 17.92,1 Z"
                fill="#18181b"
                stroke="#3f3f46"
                strokeWidth="2.5"
              />
              <path
                d="M 19 46 L 32 17 L 45 46"
                stroke="#ffffff"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 25.5 37.5 H 38.5"
                stroke="#ffffff"
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeOpacity="0.72"
              />
            </svg>
            <span>appstore-readme-stats</span>
          </a>
          <div className="flex items-center gap-3 sm:gap-5 whitespace-nowrap">
            <a
              href="#configure"
              className="hidden sm:inline text-[#cccccc] hover:text-white no-underline"
            >
              {t.navConfigure}
            </a>
            <a href="#install" className="text-[#cccccc] hover:text-white no-underline">
              {t.navSetup}
            </a>
            <a
              href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline text-[#cccccc] hover:text-white no-underline"
            >
              {t.navThemes}
            </a>
            <button
              type="button"
              id="lang-toggle"
              onClick={() => setLang(prev => (prev === 'en' ? 'ko' : 'en'))}
              className="cursor-pointer bg-transparent border-0 p-0 text-[12px] text-[#2997ff] font-semibold"
            >
              {lang === 'en' ? '한국어' : 'English'}
            </button>
          </div>
        </div>
      </nav>

      {/* Frosted Sub-Nav (52px parchment 80% + backdrop blur) */}
      <header className="apple-sub-nav sticky top-0 z-20">
        <div className="mx-auto max-w-[980px] h-full px-4 sm:px-5 flex items-center justify-between gap-2">
          <span className="font-display text-[20px] sm:text-[21px] font-semibold leading-[1.19] tracking-[0.231px] text-[#1d1d1f] truncate">
            {t.subNavTitle}
          </span>
          <div className="flex items-center gap-4 sm:gap-5 shrink-0">
            <a
              href="#configure"
              className="hidden sm:inline text-[14px] font-normal tracking-[-0.224px] text-[#1d1d1f] no-underline"
            >
              {t.subNavCustomize}
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-primary-pill !py-[6px] !px-[14px] !text-[12px]"
            >
              {t.starCta}
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Tile 1: Pure White Full-Bleed Product Hero (#ffffff) */}
        <section id="hero" className="bg-white py-16 sm:py-20 px-5">
          <div className="mx-auto max-w-[980px] text-center">
            <h1 className="font-display text-[36px] sm:text-[56px] font-semibold leading-[1.07] tracking-[-0.28px] text-[#1d1d1f]">
              {t.heroTitle}
            </h1>
            <p className="mt-3 text-[20px] sm:text-[26px] font-normal leading-[1.18] tracking-[0.196px] text-[#1d1d1f] max-w-[700px] mx-auto">
              {t.heroLead}
            </p>
            <p className="mt-2 text-[14px] font-normal tracking-[-0.224px] text-[#6e6e73]">
              {t.heroCaption}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a href="#configure" className="btn-primary-pill !text-[17px] !py-[11px] !px-[22px]">
                {t.ctaConfigure}
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary-pill !text-[17px] !py-[11px] !px-[22px]"
              >
                {t.ctaGitHub}
              </a>
            </div>

            {/* Product Artifact Stage (Apple Bento README Preview) */}
            <div className="mt-12 sm:mt-14 flex flex-col items-center">
              <div
                className={`w-full ${isWideStage ? 'max-w-[960px]' : 'max-w-[620px]'} rounded-[18px] px-6 py-10 flex flex-col items-center justify-center gap-4 transition-colors duration-200`}
                style={{
                  backgroundColor: backdrop === 'dark' ? '#0D1117' : '#f5f5f7',
                }}
              >
                {!hasAnyActiveModule && (
                  <p className="text-[14px] text-[#6e6e73] py-6">{t.emptyKitHint}</p>
                )}
                {headerPreviewSvg && (
                  <div
                    className="svg-stage w-full max-w-[868px]"
                    dangerouslySetInnerHTML={{ __html: headerPreviewSvg }}
                  />
                )}
                {bentoGridCards.length > 0 && (
                  <div
                    className={
                      bentoGridCards.length >= 2
                        ? 'w-full max-w-[884px] grid grid-cols-1 lg:grid-cols-2 gap-4 items-center justify-items-center'
                        : 'w-full flex justify-center'
                    }
                  >
                    {bentoGridCards.map(card => (
                      <div
                        key={card.id}
                        className="svg-stage w-full max-w-[495px]"
                        dangerouslySetInnerHTML={{ __html: card.svg }}
                      />
                    ))}
                  </div>
                )}
                {wideStageCards.map(card => (
                  <div
                    key={card.id}
                    className="svg-stage w-full max-w-[868px]"
                    dangerouslySetInnerHTML={{ __html: card.svg }}
                  />
                ))}
                {includeStoreCards && includeAppLinks && previewAppLinks.length > 0 && (
                  <div
                    className={`mt-1 w-full ${isWideStage ? 'max-w-[868px] justify-center' : `max-w-[495px] ${readmeTab === 'side-by-side' ? 'justify-center' : 'justify-start'}`} flex flex-wrap items-center gap-1.5`}
                  >
                    {previewAppLinks.map(entry => (
                      <a
                        key={entry.url}
                        href={entry.url}
                        target="_blank"
                        rel="noreferrer"
                        className="no-underline"
                      >
                        <kbd
                          className="inline-flex items-center rounded-[6px] border px-2 py-[3px] font-mono text-[11px] leading-[1.2] transition-opacity hover:opacity-80"
                          style={{
                            backgroundColor: backdrop === 'dark' ? '#161b22' : '#f6f8fa',
                            borderColor: backdrop === 'dark' ? '#30363d' : '#d0d7de',
                            color: backdrop === 'dark' ? '#e6edf3' : '#1f2328',
                            boxShadow:
                              backdrop === 'dark'
                                ? 'inset 0 -1px 0 #30363d'
                                : 'inset 0 -1px 0 #d0d7de',
                          }}
                        >
                          {entry.label} ↗
                        </kbd>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {includeStoreCards && hasValidPlayIds && (
                <p
                  role="note"
                  className="mt-3 max-w-[680px] text-[12px] leading-relaxed tracking-[-0.12px] text-[#6e6e73]"
                >
                  {t.playCorsNotice}
                </p>
              )}

              {/* Quick Kit templates + store sample presets directly below the artifact */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  id="kit-preset-mobile"
                  aria-pressed={
                    includeHeader && includeGitHubStats && includeTechStack && includeStoreCards
                  }
                  onClick={() => applyKitPreset('mobile-kit')}
                  className={`option-chip px-3.5 py-1.5 ${includeHeader && includeGitHubStats && includeTechStack && includeStoreCards ? 'option-chip-selected' : ''}`}
                >
                  {t.kitPresetMobileKit}
                </button>
                <button
                  type="button"
                  id="kit-preset-all-dev"
                  aria-pressed={
                    includeHeader && includeGitHubStats && includeTechStack && !includeStoreCards
                  }
                  onClick={() => applyKitPreset('all-dev')}
                  className={`option-chip px-3.5 py-1.5 ${includeHeader && includeGitHubStats && includeTechStack && !includeStoreCards ? 'option-chip-selected' : ''}`}
                >
                  {t.kitPresetAllDev}
                </button>
                <button
                  type="button"
                  id="kit-preset-store-only"
                  aria-pressed={
                    !includeHeader &&
                    !includeGitHubStats &&
                    !includeTechStack &&
                    !includeWebProjects &&
                    includeStoreCards
                  }
                  onClick={() => applyKitPreset('store-only')}
                  className={`option-chip px-3.5 py-1.5 ${!includeHeader && !includeGitHubStats && !includeTechStack && !includeWebProjects && includeStoreCards ? 'option-chip-selected' : ''}`}
                >
                  {t.kitPresetStoreOnly}
                </button>
                <button
                  type="button"
                  id="jump-to-setup"
                  onClick={handleJumpToSetup}
                  className="btn-pearl-capsule"
                >
                  {t.jumpToSetup}
                </button>
              </div>

              {includeStoreCards && !hasAnyExplicitInput && (
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                  {SAMPLE_PRESETS.map(preset => {
                    const active = preset.id === activePresetId
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        id={`preset-${preset.id}`}
                        aria-pressed={active}
                        onClick={() => {
                          setActivePresetId(preset.id)
                          setCardMode(preset.sampleCardMode ?? 'separate')
                        }}
                        className={`option-chip px-3 py-1 text-[12px] ${active ? 'option-chip-selected' : ''}`}
                      >
                        {preset.label}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Tile 2: Parchment Full-Bleed Store Configurator Grid (#f5f5f7) */}
        <section id="configure" className="bg-[#f5f5f7] py-16 sm:py-20 px-5">
          <div className="mx-auto max-w-[980px]">
            <div className="text-center mb-12">
              <h2 className="font-display text-[32px] sm:text-[40px] font-semibold leading-[1.1] tracking-[-0.28px] text-[#1d1d1f]">
                {t.configTitle}
              </h2>
              <p className="mt-2.5 text-[17px] font-normal leading-[1.47] tracking-[-0.374px] text-[#6e6e73]">
                {t.configSubtitle}
              </p>
            </div>

            {/* Apple Bento Kit Module Selector */}
            <div className="store-utility-card mb-6 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h3 className="text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]">
                    {t.kitModulesTitle}
                  </h3>
                  <p className="mt-1 text-[13.5px] font-normal tracking-[-0.2px] text-[#6e6e73]">
                    {t.kitModulesDesc}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  id="toggle-module-header"
                  aria-pressed={includeHeader}
                  onClick={() => setIncludeHeader(v => !v)}
                  className={`option-chip px-4 py-2 text-[13px] font-medium ${includeHeader ? 'option-chip-selected' : ''}`}
                >
                  {includeHeader ? '✓ ' : ''}
                  {t.moduleHeader}
                </button>
                <button
                  type="button"
                  id="toggle-module-github"
                  aria-pressed={includeGitHubStats}
                  onClick={() => setIncludeGitHubStats(v => !v)}
                  className={`option-chip px-4 py-2 text-[13px] font-medium ${includeGitHubStats ? 'option-chip-selected' : ''}`}
                >
                  {includeGitHubStats ? '✓ ' : ''}
                  {t.moduleGitHub}
                </button>
                <button
                  type="button"
                  id="toggle-module-stack"
                  aria-pressed={includeTechStack}
                  onClick={() => setIncludeTechStack(v => !v)}
                  className={`option-chip px-4 py-2 text-[13px] font-medium ${includeTechStack ? 'option-chip-selected' : ''}`}
                >
                  {includeTechStack ? '✓ ' : ''}
                  {t.moduleStack}
                </button>
                <button
                  type="button"
                  id="toggle-module-web"
                  aria-pressed={includeWebProjects}
                  onClick={() => setIncludeWebProjects(v => !v)}
                  className={`option-chip px-4 py-2 text-[13px] font-medium ${includeWebProjects ? 'option-chip-selected' : ''}`}
                >
                  {includeWebProjects ? '✓ ' : ''}
                  {t.moduleWeb}
                </button>
                <button
                  type="button"
                  id="toggle-module-media"
                  aria-pressed={includeMedia}
                  onClick={() => setIncludeMedia(v => !v)}
                  className={`option-chip px-4 py-2 text-[13px] font-medium ${includeMedia ? 'option-chip-selected' : ''}`}
                >
                  {includeMedia ? '✓ ' : ''}
                  {t.moduleMedia}
                </button>
                <button
                  type="button"
                  id="toggle-module-stores"
                  aria-pressed={includeStoreCards}
                  onClick={() => setIncludeStoreCards(v => !v)}
                  className={`option-chip px-4 py-2 text-[13px] font-medium ${includeStoreCards ? 'option-chip-selected' : ''}`}
                >
                  {includeStoreCards ? '✓ ' : ''}
                  {t.moduleStores}
                </button>
              </div>
            </div>

            {/* Bento Kit Configuration Cards (Profile Header, GitHub Stats, Tech Stack, Web Projects, Photo / Carousel) */}
            {(includeHeader ||
              includeGitHubStats ||
              includeTechStack ||
              includeWebProjects ||
              includeMedia) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {includeHeader && (
                  <div className="store-utility-card flex flex-col gap-3.5">
                    <div>
                      <h3 className="text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]">
                        {t.profileCardTitle}
                      </h3>
                      <p className="mt-1 text-[13.5px] tracking-[-0.2px] text-[#6e6e73]">
                        {t.profileCardDesc}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="profile-name"
                          className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                        >
                          {t.profileNameLabel}
                        </label>
                        <input
                          id="profile-name"
                          type="text"
                          value={profileName}
                          onChange={e => setProfileName(e.target.value)}
                          placeholder={t.profileNamePlaceholder}
                          className="apple-input rounded-[11px] px-3 py-2 text-[13px]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="profile-role"
                          className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                        >
                          {t.profileRoleLabel}
                        </label>
                        <input
                          id="profile-role"
                          type="text"
                          value={profileRole}
                          onChange={e => setProfileRole(e.target.value)}
                          placeholder={t.profileRolePlaceholder}
                          className="apple-input rounded-[11px] px-3 py-2 text-[13px]"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="profile-bio"
                        className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                      >
                        {t.profileBioLabel}
                      </label>
                      <input
                        id="profile-bio"
                        type="text"
                        value={profileBio}
                        onChange={e => setProfileBio(e.target.value)}
                        placeholder={t.profileBioPlaceholder}
                        className="apple-input rounded-[11px] px-3 py-2 text-[13px]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                      <div>
                        <label
                          htmlFor="profile-status"
                          className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                        >
                          {t.profileStatusLabel}{' '}
                          <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                        </label>
                        <input
                          id="profile-status"
                          type="text"
                          value={profileStatus}
                          onChange={e => setProfileStatus(e.target.value)}
                          placeholder={t.profileStatusPlaceholder}
                          className="apple-input rounded-[11px] px-3 py-2 text-[13px]"
                        />
                      </div>
                      <label className="flex items-start gap-2.5 cursor-pointer py-1">
                        <input
                          id="profile-avatar-toggle"
                          type="checkbox"
                          checked={profileAvatar}
                          onChange={e => setProfileAvatar(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-[#0066cc] cursor-pointer"
                        />
                        <span className="text-[12px] leading-snug text-[#1d1d1f]">
                          <strong className="font-semibold block">{t.profileAvatarLabel}</strong>
                          <span className="text-[#6e6e73]">{t.profileAvatarDesc}</span>
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {includeGitHubStats && (
                  <div className="store-utility-card flex flex-col gap-3.5">
                    <div>
                      <h3 className="text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]">
                        {t.githubCardTitle}
                      </h3>
                      <p className="mt-1 text-[13.5px] tracking-[-0.2px] text-[#6e6e73]">
                        {t.githubCardDesc}
                      </p>
                    </div>
                    <div className="text-[12px] rounded-[10px] bg-[#f5f5f7] px-3 py-2 text-[#6e6e73]">
                      {githubLookupStatus === 'loading'
                        ? t.githubLiveLoading
                        : githubLookupStatus === 'loaded' && liveGithubStats
                          ? t.githubLiveLoaded(liveGithubStats.username)
                          : t.githubLiveFallback}
                    </div>
                    <div>
                      <label
                        htmlFor="github-card-title"
                        className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                      >
                        {t.githubTitleLabel}{' '}
                        <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                      </label>
                      <input
                        id="github-card-title"
                        type="text"
                        value={githubTitle}
                        onChange={e => setGithubTitle(e.target.value)}
                        placeholder={t.githubTitlePlaceholder}
                        className="apple-input rounded-[11px] px-3 py-2 text-[13px]"
                      />
                    </div>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        id="github-include-private"
                        type="checkbox"
                        checked={githubIncludePrivate}
                        onChange={e => setGithubIncludePrivate(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#0066cc] cursor-pointer"
                      />
                      <span className="text-[12px] leading-snug text-[#1d1d1f]">
                        <strong className="font-semibold block">{t.githubPrivateLabel}</strong>
                        <span className="text-[#6e6e73]">{t.githubPrivateDesc}</span>
                      </span>
                    </label>
                    <div>
                      <span className="block text-[12px] font-semibold text-[#1d1d1f] mb-1.5">
                        {t.githubHideLabel}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {GITHUB_HIDE_OPTIONS.map(opt => {
                          const active = githubHide.includes(opt)
                          return (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleGithubHide(opt)}
                              className={`option-chip px-3 py-1 text-[12px] ${active ? 'option-chip-selected' : ''}`}
                            >
                              {opt}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {includeTechStack && (
                  <div className="store-utility-card flex flex-col gap-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        <h3 className="text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]">
                          {t.stackCardTitle}
                        </h3>
                        <p className="mt-1 text-[13.5px] tracking-[-0.2px] text-[#6e6e73]">
                          {t.stackCardDesc}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setTechStackInput(STACK_PRESETS.mobile)}
                          className="option-chip px-2.5 py-1 text-[11.5px]"
                        >
                          {t.stackPresetMobile}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTechStackInput(STACK_PRESETS.web)}
                          className="option-chip px-2.5 py-1 text-[11.5px]"
                        >
                          {t.stackPresetWeb}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTechStackInput(STACK_PRESETS.backend)}
                          className="option-chip px-2.5 py-1 text-[11.5px]"
                        >
                          {t.stackPresetBackend}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="tech-stack-input"
                        className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                      >
                        {t.stackInputLabel}
                      </label>
                      <textarea
                        id="tech-stack-input"
                        rows={2}
                        value={techStackInput}
                        onChange={e => setTechStackInput(e.target.value)}
                        placeholder={STACK_PRESETS.mobile}
                        className="apple-input rounded-[11px] px-3 py-2 font-mono text-[12.5px] resize-y"
                      />
                      <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.stackInputHint}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="stack-title"
                          className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                        >
                          {t.stackTitleLabel}{' '}
                          <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                        </label>
                        <input
                          id="stack-title"
                          type="text"
                          value={stackTitle}
                          onChange={e => setStackTitle(e.target.value)}
                          placeholder={t.stackTitlePlaceholder}
                          className="apple-input rounded-[11px] px-3 py-2 text-[13px]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="stack-subtitle"
                          className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                        >
                          {t.stackSubtitleLabel}{' '}
                          <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                        </label>
                        <input
                          id="stack-subtitle"
                          type="text"
                          value={stackSubtitle}
                          onChange={e => setStackSubtitle(e.target.value)}
                          placeholder={t.stackSubtitlePlaceholder}
                          className="apple-input rounded-[11px] px-3 py-2 text-[13px]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {includeWebProjects && (
                  <div className="store-utility-card flex flex-col gap-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        <h3 className="text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]">
                          {t.webCardTitle}
                        </h3>
                        <p className="mt-1 text-[13.5px] tracking-[-0.2px] text-[#6e6e73]">
                          {t.webCardDesc}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setWebProjectsInput(WEB_PRESETS.dual)
                            setWebLayout('card')
                          }}
                          className="option-chip px-2.5 py-1 text-[11.5px]"
                        >
                          {t.webPresetDual}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setWebProjectsInput(WEB_PRESETS.wide)
                            setWebLayout('wide')
                          }}
                          className="option-chip px-2.5 py-1 text-[11.5px]"
                        >
                          {t.webPresetWide}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="web-projects-input"
                        className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                      >
                        {t.webInputLabel}
                      </label>
                      <textarea
                        id="web-projects-input"
                        rows={4}
                        value={webProjectsInput}
                        onChange={e => setWebProjectsInput(e.target.value)}
                        placeholder="https://linear.app"
                        className="apple-input rounded-[11px] px-3 py-2 font-mono text-[12px] resize-y"
                      />
                      <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.webInputHint}</p>
                      {parsedWebState.invalid && (
                        <p className="mt-1 text-[11.5px] text-[#d70015]">{t.webInvalidWarning}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] font-semibold text-[#1d1d1f] mr-1">
                        {t.webLayoutLabel}
                      </span>
                      <button
                        type="button"
                        id="web-layout-card"
                        aria-pressed={webLayout === 'card'}
                        onClick={() => setWebLayout('card')}
                        className={`option-chip px-3 py-1 text-[12px] ${webLayout === 'card' ? 'option-chip-selected' : ''}`}
                      >
                        {t.webLayoutCard}
                      </button>
                      <button
                        type="button"
                        id="web-layout-wide"
                        aria-pressed={webLayout === 'wide'}
                        onClick={() => setWebLayout('wide')}
                        className={`option-chip px-3 py-1 text-[12px] ${webLayout === 'wide' ? 'option-chip-selected' : ''}`}
                      >
                        {t.webLayoutWide}
                      </button>
                    </div>
                  </div>
                )}

                {includeMedia && (
                  <div className="store-utility-card flex flex-col gap-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        <h3 className="text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]">
                          {t.mediaCardTitle}
                        </h3>
                        <p className="mt-1 text-[13.5px] tracking-[-0.2px] text-[#6e6e73]">
                          {t.mediaCardDesc}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setMediaItemsInput(MEDIA_PRESETS.single)}
                          className="option-chip px-2.5 py-1 text-[11.5px]"
                        >
                          {t.mediaPresetSingle}
                        </button>
                        <button
                          type="button"
                          onClick={() => setMediaItemsInput(MEDIA_PRESETS.carousel)}
                          className="option-chip px-2.5 py-1 text-[11.5px]"
                        >
                          {t.mediaPresetCarousel}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="media-items-input"
                        className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                      >
                        {t.mediaInputLabel}
                      </label>
                      <textarea
                        id="media-items-input"
                        rows={4}
                        value={mediaItemsInput}
                        onChange={e => setMediaItemsInput(e.target.value)}
                        placeholder={MEDIA_PRESETS.single}
                        className="apple-input rounded-[11px] px-3 py-2 font-mono text-[12px] resize-y"
                      />
                      <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.mediaInputHint}</p>
                      {parsedMediaState.invalid && (
                        <p className="mt-1 text-[11.5px] text-[#d70015]">{t.mediaInvalidWarning}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12px] font-semibold text-[#1d1d1f] mr-1">
                          {t.mediaLayoutLabel}
                        </span>
                        <button
                          type="button"
                          id="media-layout-card"
                          aria-pressed={mediaLayout === 'card'}
                          onClick={() => setMediaLayout('card')}
                          className={`option-chip px-3 py-1 text-[12px] ${mediaLayout === 'card' ? 'option-chip-selected' : ''}`}
                        >
                          {t.mediaLayoutCard}
                        </button>
                        <button
                          type="button"
                          id="media-layout-wide"
                          aria-pressed={mediaLayout === 'wide'}
                          onClick={() => setMediaLayout('wide')}
                          className={`option-chip px-3 py-1 text-[12px] ${mediaLayout === 'wide' ? 'option-chip-selected' : ''}`}
                        >
                          {t.mediaLayoutWide}
                        </button>
                      </div>
                      {parsedMediaState.slides.length > 1 && (
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor="media-interval"
                            className="text-[12px] font-semibold text-[#1d1d1f]"
                          >
                            {t.mediaIntervalLabel}
                          </label>
                          <input
                            id="media-interval"
                            type="number"
                            min={2}
                            max={15}
                            value={mediaInterval}
                            onChange={e => {
                              const val = Number(e.target.value)
                              if (Number.isFinite(val)) {
                                setMediaInterval(Math.max(2, Math.min(15, Math.round(val))))
                              }
                            }}
                            className="apple-input !w-[64px] rounded-[11px] px-2.5 py-1 text-center font-mono text-[12.5px]"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className={`grid grid-cols-1 ${includeStoreCards ? 'md:grid-cols-2' : ''} gap-6`}>
              {/* Utility Card 1: App Store & Google Play Links + How to find ID */}
              {includeStoreCards && (
                <div className="store-utility-card flex flex-col justify-between gap-4">
                  <div>
                    <label
                      htmlFor="appstore-urls"
                      className="block text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]"
                    >
                      {t.urlsLabel}
                    </label>
                    <p className="mt-1 text-[14px] font-normal tracking-[-0.224px] text-[#6e6e73]">
                      {t.urlsDesc}
                    </p>
                    <textarea
                      id="appstore-urls"
                      rows={4}
                      value={urlInput}
                      onChange={e => setUrlInput(e.target.value)}
                      placeholder={
                        'https://apps.apple.com/us/app/claude-by-anthropic/id6473753684\nhttps://play.google.com/store/apps/details?id=com.anthropic.claude'
                      }
                      className="apple-input mt-4 rounded-[11px] px-3.5 py-2.5 font-mono text-[13px] resize-y"
                    />

                    {/* Compact ID finder micro-guide */}
                    <div className="mt-3 pt-3 border-t border-[#e0e0e0] text-[12px] leading-relaxed tracking-[-0.12px] text-[#6e6e73] space-y-1">
                      <div className="font-semibold text-[#1d1d1f]">{t.urlsHowToTitle}</div>
                      <div>• {t.urlsHowToApp}</div>
                      <div>• {t.urlsHowToDev}</div>
                      <div>• {t.urlsHowToPlay}</div>
                    </div>
                  </div>

                  <div className="text-[12px] font-normal tracking-[-0.12px] text-[#6e6e73] min-h-[18px] space-y-1">
                    {lookupStatus === 'loading' && <span className="block">{t.fetchingLive}</span>}
                    {lookupStatus === 'loaded' && liveSummary && (
                      <span className="block text-[#0066cc] font-semibold">
                        {t.liveLoaded(
                          appStorePreviewSummary?.totalApps ?? primaryPreviewSummary.totalApps
                        )}
                      </span>
                    )}
                    {lookupStatus === 'error' && (
                      <span className="block text-[#b42318] font-medium">{lookupError}</span>
                    )}
                    {playDetectedParts.length > 0 && (
                      <span className="block text-[#0066cc] font-semibold">
                        {t.playDetected(playDetectedParts)}
                      </span>
                    )}
                    {parsedInput.unrecognized.length > 0 && (
                      <span className="block">
                        {t.ignoredLabel} {parsedInput.unrecognized.slice(0, 3).join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Utility Card 2: GitHub Repository, Storefronts & Optional Overrides */}
              <div className="store-utility-card flex flex-col justify-between gap-4">
                <div>
                  <label
                    htmlFor="github-username"
                    className="block text-[13px] font-semibold leading-[1.35] tracking-[-0.18px] text-[#1d1d1f] mb-1.5"
                  >
                    {t.usernameLabel}
                  </label>
                  <input
                    id="github-username"
                    type="text"
                    value={githubUsername}
                    onChange={e => setGithubUsername(e.target.value)}
                    placeholder={t.usernamePlaceholder}
                    aria-invalid={hasInvalidUsername}
                    className="apple-input h-[40px] rounded-[11px] px-3.5"
                  />
                  {hasInvalidUsername ? (
                    <p className="mt-1.5 text-[12px] leading-[1.35] tracking-[-0.12px] text-[#b42318]">
                      {t.invalidUsernameWarning}
                    </p>
                  ) : quickLinks.isReady ? (
                    <p className="mt-1.5 text-[12px] leading-[1.35] tracking-[-0.12px] text-[#6e6e73]">
                      {t.usernameTargetPrefix}{' '}
                      <a
                        href={quickLinks.profileRepoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-[#0066cc] no-underline hover:underline"
                      >
                        github.com/{quickLinks.username}/{quickLinks.username} ↗
                      </a>
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[12px] leading-[1.35] tracking-[-0.12px] text-[#6e6e73]">
                      {t.usernameHint}
                    </p>
                  )}
                </div>

                {includeStoreCards && showAppStoreSection && (
                  <div className="border-t border-[#ececef] pt-4">
                    <div className="flex items-baseline justify-between gap-2 mb-2.5">
                      <span className="text-[13px] font-semibold leading-[1.35] tracking-[-0.18px] text-[#1d1d1f]">
                        {t.storefrontsLabel}
                      </span>
                      <span className="text-[12px] leading-[1.35] tracking-[-0.12px] text-[#6e6e73]">
                        {t.storefrontsLimit(effectiveCountries.length)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {displayedCountries.map(code => {
                        const selected = effectiveCountries.includes(code)
                        return (
                          <button
                            key={code}
                            type="button"
                            id={`country-${code}`}
                            aria-pressed={selected}
                            onClick={() => toggleCountry(code)}
                            className={`option-chip h-[34px] px-3.5 inline-flex items-center justify-center text-[13px] font-medium uppercase ${selected ? 'option-chip-selected' : ''}`}
                          >
                            {code}
                          </button>
                        )
                      })}
                      <div className="inline-flex items-center h-[34px] rounded-full border border-[#e0e0e0] bg-[#fafafc] pl-3 pr-1 gap-1 transition-colors focus-within:border-[#0071e3] focus-within:bg-white">
                        <input
                          id="custom-country"
                          type="text"
                          maxLength={2}
                          value={customCountryInput}
                          onChange={e =>
                            setCustomCountryInput(e.target.value.replace(/[^a-z]/gi, ''))
                          }
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              handleAddCustomCountry()
                            }
                          }}
                          placeholder={t.customCountryPlaceholder}
                          aria-label={t.customCountryAria}
                          className="w-[26px] bg-transparent border-0 outline-none text-center font-mono text-[12px] font-medium uppercase text-[#1d1d1f] placeholder:text-[#8e8e93]"
                        />
                        <button
                          type="button"
                          id="add-custom-country"
                          disabled={
                            effectiveCountries.length >= 5 ||
                            !/^[a-z]{2}$/i.test(customCountryInput.trim())
                          }
                          onClick={handleAddCustomCountry}
                          className="h-[26px] px-2.5 rounded-full bg-[#e8e8ed] text-[#1d1d1f] text-[12px] font-medium border-0 cursor-pointer transition-colors enabled:bg-[#0066cc] enabled:text-white disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          {t.addCountryBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {includeStoreCards && showPlayStoreSection && (
                  <div className="border-t border-[#ececef] pt-4 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold leading-[1.35] tracking-[-0.18px] text-[#1d1d1f]">
                        {t.playRegionLabel}
                      </span>
                      <span className="text-[12px] leading-[1.35] tracking-[-0.12px] text-[#6e6e73]">
                        {t.playRegionHint}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {Array.from(new Set([...POPULAR_COUNTRIES, effectivePlayCountry])).map(
                        code => {
                          const selected = effectivePlayCountry === code
                          return (
                            <button
                              key={code}
                              type="button"
                              id={`play-country-${code}`}
                              aria-pressed={selected}
                              onClick={() => setManualPlayCountry(code)}
                              className={`option-chip h-[34px] px-3.5 inline-flex items-center justify-center text-[13px] font-medium uppercase ${selected ? 'option-chip-selected' : ''}`}
                            >
                              {code}
                            </button>
                          )
                        }
                      )}
                      <label className="inline-flex items-center gap-1.5 ml-auto text-[12px] text-[#6e6e73]">
                        <span>{t.playLangLabel}</span>
                        <select
                          id="play-lang"
                          value={effectivePlayLang}
                          onChange={e => setManualPlayLang(e.target.value)}
                          className="h-[34px] rounded-full border border-[#e0e0e0] bg-[#fafafc] px-3 font-mono text-[12px] font-medium uppercase text-[#1d1d1f] outline-none cursor-pointer"
                        >
                          {Array.from(new Set([...POPULAR_PLAY_LANGS, effectivePlayLang])).map(
                            code => (
                              <option key={code} value={code}>
                                {code}
                              </option>
                            )
                          )}
                        </select>
                      </label>
                    </div>
                  </div>
                )}

                {includeStoreCards && showDualStoreOptions && (
                  <div className="border-t border-[#ececef] pt-4 space-y-3">
                    <div>
                      <span className="block text-[13px] font-semibold leading-[1.35] tracking-[-0.18px] text-[#1d1d1f] mb-2">
                        {t.cardModeLabel}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {CARD_MODES.map(mode => {
                          const selected = cardMode === mode
                          const label =
                            mode === 'separate'
                              ? t.cardModeSeparate
                              : mode === 'unified'
                                ? t.cardModeUnified
                                : t.cardModeBoth
                          return (
                            <button
                              key={mode}
                              type="button"
                              id={`card-mode-${mode}`}
                              aria-pressed={selected}
                              onClick={() => setCardMode(mode)}
                              className={`option-chip h-[34px] px-3.5 inline-flex items-center justify-center text-[13px] font-medium ${selected ? 'option-chip-selected' : ''}`}
                            >
                              {label}
                            </button>
                          )
                        })}
                      </div>
                      <p className="mt-1.5 text-[12px] leading-[1.35] tracking-[-0.12px] text-[#6e6e73]">
                        {t.cardModeHint}
                      </p>
                    </div>

                    {cardMode !== 'separate' && (
                      <div>
                        <label
                          htmlFor="pair-apps"
                          className="flex items-baseline gap-1 text-[13px] font-semibold leading-[1.35] tracking-[-0.18px] text-[#1d1d1f] mb-1.5 whitespace-nowrap"
                        >
                          <span>{t.pairAppsLabel}</span>
                          <span className="font-normal text-[12px] text-[#6e6e73]">
                            {t.optionalTag}
                          </span>
                        </label>
                        <input
                          id="pair-apps"
                          type="text"
                          value={pairAppsInput}
                          onChange={e => setPairAppsInput(e.target.value)}
                          placeholder={t.pairAppsPlaceholder}
                          aria-invalid={Boolean(parsedPairAppsState.error)}
                          className="apple-input h-[40px] rounded-[11px] px-3.5 font-mono text-[13px]"
                        />
                        <p
                          className={`mt-1.5 text-[12px] leading-[1.35] tracking-[-0.12px] ${
                            parsedPairAppsState.error ? 'text-[#b42318]' : 'text-[#6e6e73]'
                          }`}
                        >
                          {parsedPairAppsState.error ? t.invalidPairAppsWarning : t.pairAppsHint}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {includeStoreCards && (
                  <div className="border-t border-[#ececef] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div>
                      <label
                        htmlFor="custom-title"
                        className="flex items-baseline gap-1 text-[13px] font-semibold leading-[1.35] tracking-[-0.18px] text-[#1d1d1f] mb-1.5 whitespace-nowrap"
                      >
                        <span>{t.customTitleLabel}</span>
                        <span className="font-normal text-[12px] text-[#6e6e73]">
                          {t.optionalTag}
                        </span>
                      </label>
                      <input
                        id="custom-title"
                        type="text"
                        maxLength={80}
                        value={customTitle}
                        onChange={e => setCustomTitle(e.target.value)}
                        placeholder={t.customTitlePlaceholder}
                        className="apple-input h-[40px] rounded-[11px] px-3.5"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="exclude-apps"
                        className="flex items-baseline gap-1 text-[13px] font-semibold leading-[1.35] tracking-[-0.18px] text-[#1d1d1f] mb-1.5 whitespace-nowrap"
                      >
                        <span>{t.excludeLabel}</span>
                        <span className="font-normal text-[12px] text-[#6e6e73]">
                          {t.optionalTag}
                        </span>
                      </label>
                      <input
                        id="exclude-apps"
                        type="text"
                        value={excludeInput}
                        onChange={e => setExcludeInput(e.target.value)}
                        placeholder={t.excludePlaceholder}
                        className="apple-input h-[40px] rounded-[11px] px-3.5 font-mono text-[13px]"
                      />
                      {parsedExcludeResult.unrecognized.length > 0 && (
                        <p className="mt-1.5 text-[12px] leading-[1.35] tracking-[-0.12px] text-[#6e6e73]">
                          {t.ignoredLabel} {parsedExcludeResult.unrecognized.slice(0, 3).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <details className="border-t border-[#ececef] pt-3.5 group">
                  <summary className="cursor-pointer select-none list-none flex items-center justify-between text-[12px] font-medium text-[#6e6e73] hover:text-[#1d1d1f]">
                    <span>
                      {t.advancedBranchToggle}{' '}
                      <code className="font-mono text-[#1d1d1f]">
                        ({targetBranch.trim() || 'appstore-stats'})
                      </code>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[11px] transition-transform group-open:rotate-180"
                    >
                      ▾
                    </span>
                  </summary>
                  <div className="mt-3">
                    <label
                      htmlFor="target-branch"
                      className="block text-[13px] font-semibold leading-[1.35] tracking-[-0.18px] text-[#1d1d1f] mb-1.5"
                    >
                      {t.branchLabel}
                    </label>
                    <input
                      id="target-branch"
                      type="text"
                      value={targetBranch}
                      onChange={e => setTargetBranch(e.target.value)}
                      placeholder="appstore-stats"
                      aria-invalid={hasInvalidBranch}
                      className="apple-input h-[40px] rounded-[11px] px-3.5 font-mono text-[13px]"
                    />
                    <p
                      className={`mt-1.5 text-[12px] leading-[1.35] tracking-[-0.12px] ${
                        hasInvalidBranch ? 'text-[#b42318]' : 'text-[#6e6e73]'
                      }`}
                    >
                      {hasInvalidBranch ? t.invalidBranchWarning : t.branchHint}
                    </p>
                  </div>
                </details>
              </div>

              {/* Utility Card 3: Theme & Backdrop */}
              <div className="store-utility-card space-y-5">
                <div>
                  <span className="block text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f] mb-3">
                    {t.appearanceTitle}
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {THEME_NAMES.map(name => {
                      const active = selectedTheme === name
                      const swatchBg =
                        name === 'auto'
                          ? 'linear-gradient(135deg, #ffffff 50%, #0D1117 50%)'
                          : name === 'play-light'
                            ? 'linear-gradient(135deg, #ffffff 55%, #01875f 55%)'
                            : name === 'play-dark'
                              ? 'linear-gradient(135deg, #1c1b1f 55%, #34a853 55%)'
                              : THEMES[name].bg === 'none'
                                ? 'repeating-conic-gradient(#d2d2d7 0% 25%, #ffffff 0% 50%) 50% / 6px 6px'
                                : THEMES[name].bg
                      return (
                        <button
                          key={name}
                          type="button"
                          id={`theme-${name}`}
                          aria-pressed={active}
                          onClick={() => handleSelectTheme(name)}
                          className={`option-chip px-3.5 py-2 inline-flex items-center gap-2 ${active ? 'option-chip-selected' : ''}`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/20 shrink-0"
                            style={{ background: swatchBg }}
                          />
                          <span>{getThemeLabel(name)}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-[14px] font-semibold tracking-[-0.224px] text-[#1d1d1f] mb-2">
                    {t.previewSurfaceLabel}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      id="backdrop-light"
                      aria-pressed={backdrop === 'light'}
                      onClick={() => setBackdrop('light')}
                      className={`option-chip px-4 py-1.5 ${backdrop === 'light' ? 'option-chip-selected' : ''}`}
                    >
                      {t.surfaceLight}
                    </button>
                    <button
                      type="button"
                      id="backdrop-dark"
                      aria-pressed={backdrop === 'dark'}
                      onClick={() => setBackdrop('dark')}
                      className={`option-chip px-4 py-1.5 ${backdrop === 'dark' ? 'option-chip-selected' : ''}`}
                    >
                      {t.surfaceDark}
                    </button>
                  </div>
                </div>
              </div>

              {/* Utility Card 4: Cold-Start & Metric Visibility */}
              <div className="store-utility-card space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="block text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]">
                      {t.coldStartTitle}
                    </span>
                    <p className="mt-1 text-[14px] font-normal tracking-[-0.224px] text-[#6e6e73]">
                      {t.coldStartDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    id="toggle-cold-start"
                    role="switch"
                    aria-checked={simulateColdStart}
                    onClick={() => setSimulateColdStart(v => !v)}
                    className={`option-chip shrink-0 px-4 py-1.5 ${simulateColdStart ? 'option-chip-selected' : ''}`}
                  >
                    {simulateColdStart ? 'On' : 'Off'}
                  </button>
                </div>

                {showPlayStoreSection && !(showDualStoreOptions && cardMode === 'unified') && (
                  <div className="border-t border-[#ececef] pt-4 flex items-start justify-between gap-4">
                    <div>
                      <span className="block text-[14px] font-semibold tracking-[-0.224px] text-[#1d1d1f]">
                        {t.showDownloadsTitle}
                      </span>
                      <p className="mt-1 text-[13px] font-normal tracking-[-0.18px] text-[#6e6e73]">
                        {t.showDownloadsDesc}
                      </p>
                    </div>
                    <button
                      type="button"
                      id="toggle-show-downloads"
                      role="switch"
                      aria-checked={showDownloads}
                      onClick={() => setShowDownloads(v => !v)}
                      className={`option-chip shrink-0 px-4 py-1.5 ${showDownloads ? 'option-chip-selected' : ''}`}
                    >
                      {showDownloads ? 'On' : 'Off'}
                    </button>
                  </div>
                )}

                <div>
                  <span className="block text-[14px] font-semibold tracking-[-0.224px] text-[#1d1d1f] mb-2">
                    {t.hideFieldsLabel}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {HIDE_OPTIONS.map(opt => {
                      const active = hideOptions.includes(opt)
                      return (
                        <button
                          key={opt}
                          type="button"
                          id={`hide-${opt}`}
                          aria-pressed={active}
                          onClick={() => toggleHideOption(opt)}
                          className={`option-chip px-3.5 py-1.5 ${active ? 'option-chip-selected' : ''}`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tile 3: Near-Black Full-Bleed Tile (#272729) — 3-Step Guided Setup & FAQ */}
        <section id="install" className="bg-[#272729] text-white py-16 sm:py-20 px-5">
          <div className="mx-auto max-w-[980px]">
            <div className="text-center mb-12">
              <h2 className="font-display text-[32px] sm:text-[40px] font-semibold leading-[1.1] tracking-[-0.28px] text-white">
                {t.installTitle}
              </h2>
              <p className="mt-2.5 text-[17px] font-normal leading-[1.47] tracking-[-0.374px] text-[#cccccc] max-w-[680px] mx-auto">
                {t.installSubtitle}
              </p>
              {!quickLinks.isReady && (
                <p className="mt-3 text-[14px] font-normal tracking-[-0.224px] text-[#2997ff]">
                  {t.usernameReminder}
                </p>
              )}
            </div>

            <div className="space-y-6">
              {/* Step 1: Create Workflow YAML */}
              <div className="rounded-[18px] bg-[#252527] border border-white/10 overflow-hidden">
                <div className="px-6 py-5 flex flex-wrap items-center justify-between gap-4 border-b border-white/10">
                  <div className="max-w-[640px]">
                    <h3 className="text-[17px] font-semibold tracking-[-0.374px] text-white m-0">
                      {t.step1Title}
                    </h3>
                    <p className="mt-1 text-[14px] font-normal tracking-[-0.224px] text-[#cccccc] m-0">
                      {t.step1Desc}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {quickLinks.isReady && (
                      <a
                        href={quickLinks.createWorkflowUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[14px] font-normal tracking-[-0.224px] text-[#2997ff] no-underline hover:underline"
                      >
                        {t.step1Link}
                      </a>
                    )}
                    <button
                      type="button"
                      id="copy-workflow"
                      onClick={() => copyToClipboard(workflowYaml, 'Workflow YAML')}
                      className="btn-primary-pill"
                    >
                      {t.copyYaml}
                    </button>
                  </div>
                </div>
                <pre className="m-0 p-6 text-[13px] leading-relaxed text-[#f5f5f7] overflow-x-auto font-mono">
                  <code>{workflowYaml}</code>
                </pre>
              </div>

              {/* Step 2: Run Workflow Once (Explicit Callout) */}
              <div className="rounded-[18px] bg-[#2a2a2c] border border-white/10 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="max-w-[650px]">
                  <h3 className="text-[17px] font-semibold tracking-[-0.374px] text-white m-0">
                    {t.step2Title}
                  </h3>
                  <p className="mt-1.5 text-[14px] font-normal leading-relaxed tracking-[-0.224px] text-[#cccccc] m-0">
                    {t.step2Desc}
                  </p>
                  <p className="mt-2 text-[12px] font-normal tracking-[-0.12px] text-[#cccccc]/80 m-0">
                    {t.step2Note}
                  </p>
                </div>
                {quickLinks.isReady && (
                  <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                    <a
                      href={quickLinks.actionsTabUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary-pill"
                    >
                      {t.step2ActionsLink}
                    </a>
                    <a
                      href={quickLinks.permissionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[12px] font-normal tracking-[-0.12px] text-[#2997ff] no-underline hover:underline"
                    >
                      {t.step2PermsLink}
                    </a>
                  </div>
                )}
              </div>

              {/* Step 3: Embed in README */}
              <div className="rounded-[18px] bg-[#252527] border border-white/10 overflow-hidden">
                <div className="px-6 py-5 flex flex-wrap items-center justify-between gap-4 border-b border-white/10">
                  <div>
                    <h3 className="text-[17px] font-semibold tracking-[-0.374px] text-white m-0">
                      {t.step3Title}
                    </h3>
                    <p className="mt-1 text-[14px] font-normal tracking-[-0.224px] text-[#cccccc] m-0">
                      {t.step3Desc}
                    </p>
                    <div
                      role="tablist"
                      aria-label="README embed format"
                      className="mt-3 flex flex-wrap items-center gap-3 text-[14px]"
                    >
                      <button
                        type="button"
                        id="tab-markdown"
                        role="tab"
                        aria-selected={readmeTab === 'markdown'}
                        onClick={() => setReadmeTab('markdown')}
                        className={`cursor-pointer bg-transparent border-0 p-0 ${
                          readmeTab === 'markdown'
                            ? 'text-[#2997ff] font-semibold'
                            : 'text-[#cccccc] font-normal'
                        }`}
                      >
                        {t.tabMarkdown}
                      </button>
                      <span aria-hidden="true" className="text-white/25">
                        ·
                      </span>
                      <button
                        type="button"
                        id="tab-picture"
                        role="tab"
                        aria-selected={readmeTab === 'picture'}
                        onClick={() => setReadmeTab('picture')}
                        className={`cursor-pointer bg-transparent border-0 p-0 ${
                          readmeTab === 'picture'
                            ? 'text-[#2997ff] font-semibold'
                            : 'text-[#cccccc] font-normal'
                        }`}
                      >
                        {t.tabPicture}
                      </button>
                      <span aria-hidden="true" className="text-white/25">
                        ·
                      </span>
                      <button
                        type="button"
                        id="tab-side-by-side"
                        role="tab"
                        aria-selected={readmeTab === 'side-by-side'}
                        onClick={() => setReadmeTab('side-by-side')}
                        className={`cursor-pointer bg-transparent border-0 p-0 ${
                          readmeTab === 'side-by-side'
                            ? 'text-[#2997ff] font-semibold'
                            : 'text-[#cccccc] font-normal'
                        }`}
                      >
                        {t.tabSideBySide}
                      </button>
                    </div>
                    <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-[#cccccc]">
                      <div className="inline-flex items-center gap-2">
                        <span className="text-[#999999]">{t.cardLinkLabel}</span>
                        <button
                          type="button"
                          id="link-target-repo"
                          aria-pressed={cardLinkTarget === 'repo'}
                          onClick={() => setCardLinkTarget('repo')}
                          className={`cursor-pointer bg-transparent border-0 p-0 ${
                            cardLinkTarget === 'repo'
                              ? 'text-[#2997ff] font-semibold'
                              : 'text-[#cccccc] font-normal'
                          }`}
                        >
                          {t.cardLinkRepo}
                        </button>
                        <span aria-hidden="true" className="text-white/25">
                          /
                        </span>
                        <button
                          type="button"
                          id="link-target-appstore"
                          aria-pressed={cardLinkTarget === 'appstore'}
                          onClick={() => setCardLinkTarget('appstore')}
                          className={`cursor-pointer bg-transparent border-0 p-0 ${
                            cardLinkTarget === 'appstore'
                              ? 'text-[#2997ff] font-semibold'
                              : 'text-[#cccccc] font-normal'
                          }`}
                        >
                          {t.cardLinkAppStore}
                        </button>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          id="toggle-app-links"
                          type="checkbox"
                          checked={includeAppLinks}
                          onChange={e => setIncludeAppLinks(e.target.checked)}
                          className="accent-[#0071e3] cursor-pointer"
                        />
                        <span className={includeAppLinks ? 'text-white font-semibold' : ''}>
                          {t.includeAppLinksLabel}
                        </span>
                      </label>
                    </div>
                    {includeAppLinks &&
                      effectiveCountries.length > 1 &&
                      appStoreChipLinks.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px]">
                          <span className="text-[#999999]">{t.appLinkStoreLabel}</span>
                          {appStoreChipLinks.map(entry => {
                            const storeOptions = effectiveCountries.includes(entry.country)
                              ? effectiveCountries
                              : [...effectiveCountries, entry.country]
                            return (
                              <span
                                key={entry.trackId}
                                className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/15 bg-white/[0.04] pl-2.5 pr-1.5 py-1 text-[#f5f5f7]"
                              >
                                <span className="max-w-[140px] truncate">{entry.label}</span>
                                <select
                                  id={`app-store-${entry.trackId}`}
                                  aria-label={`${entry.label} storefront`}
                                  value={entry.country}
                                  onChange={e =>
                                    setAppCountryOverrides(prev => ({
                                      ...prev,
                                      [entry.trackId]: e.target.value,
                                    }))
                                  }
                                  className="rounded-[5px] border border-white/15 bg-[#1d1d1f] px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#2997ff] cursor-pointer outline-none"
                                >
                                  {storeOptions.map(code => (
                                    <option key={code} value={code} className="bg-[#1d1d1f]">
                                      {code.toUpperCase()}
                                    </option>
                                  ))}
                                </select>
                              </span>
                            )
                          })}
                        </div>
                      )}
                    {readmeTab === 'picture' && (
                      <p
                        role="note"
                        className="mt-3 rounded-[10px] bg-[#2997ff]/10 border border-[#2997ff]/30 px-3 py-2 text-[12px] leading-relaxed text-[#d6e8ff] max-w-[640px]"
                      >
                        {t.pictureWorkflowWarning(workflowThemes.join(','))}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {quickLinks.isReady && (
                      <a
                        href={quickLinks.editReadmeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[14px] font-normal tracking-[-0.224px] text-[#2997ff] no-underline hover:underline"
                      >
                        {t.step3Link}
                      </a>
                    )}
                    <button
                      type="button"
                      id="copy-readme"
                      onClick={() =>
                        copyToClipboard(
                          activeReadmeCode,
                          readmeTab === 'picture'
                            ? t.tabPicture
                            : readmeTab === 'markdown'
                              ? t.tabMarkdown
                              : t.tabSideBySide
                        )
                      }
                      className="btn-primary-pill"
                    >
                      {t.copySnippet}
                    </button>
                  </div>
                </div>
                <pre className="m-0 p-6 text-[13px] leading-relaxed text-[#f5f5f7] overflow-x-auto font-mono">
                  <code>{activeReadmeCode}</code>
                </pre>
              </div>
            </div>

            {/* Quick Troubleshooting FAQ inside the dark setup section */}
            <div className="mt-14 pt-10 border-t border-white/10">
              <h3 className="font-display text-[21px] font-semibold tracking-[0.231px] text-white mb-6">
                {t.faqTitle}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {t.faqs.map(item => (
                  <div
                    key={item.q}
                    className="rounded-[18px] bg-[#252527] border border-white/10 p-5"
                  >
                    <h4 className="text-[14px] font-semibold leading-snug tracking-[-0.224px] text-white m-0">
                      {item.q}
                    </h4>
                    <p className="mt-2 text-[13px] font-normal leading-relaxed tracking-[-0.12px] text-[#cccccc] m-0">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Parchment Footer (#f5f5f7) */}
      <footer className="bg-[#f5f5f7] py-12 px-5">
        <div className="mx-auto max-w-[980px] border-t border-[#e0e0e0] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px] font-normal leading-normal tracking-[-0.12px] text-[#6e6e73]">
          <span>
            {t.footerLeftPrefix}{' '}
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[#0066cc] no-underline"
            >
              SeungJin051
            </a>
          </span>
          <span>{t.footerRight}</span>
        </div>
      </footer>

      {/* Copy Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#1d1d1f] text-white px-5 py-2 text-[14px] font-normal tracking-[-0.224px]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  )
}
