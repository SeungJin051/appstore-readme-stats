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
type ModuleTab = 'header' | 'github' | 'stack' | 'web' | 'media' | 'stores'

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

function IosSwitch({
  id,
  checked,
  label,
  onToggle,
}: {
  id?: string
  checked: boolean
  label: string
  onToggle: () => void
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={e => {
        e.stopPropagation()
        onToggle()
      }}
      className="ios-switch"
    >
      <span className="ios-switch-thumb" />
    </button>
  )
}

export function App() {
  const [lang, setLang] = useState<PlaygroundLang>('en')
  const [activeTab, setActiveTab] = useState<ModuleTab>('header')

  // Apple Bento README Kit module toggles (default: balanced 2-column Mobile + Bento kit)
  const [includeHeader, setIncludeHeader] = useState(true)
  const [includeGitHubStats, setIncludeGitHubStats] = useState(true)
  const [includeTechStack, setIncludeTechStack] = useState(true)
  const [includeWebProjects, setIncludeWebProjects] = useState(false)
  const [includeMedia, setIncludeMedia] = useState(false)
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

  // Store & Shared settings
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
  const [cardMode, setCardMode] = useState<CardMode>('separate')
  const [pairAppsInput, setPairAppsInput] = useState('')
  const [simulateColdStart, setSimulateColdStart] = useState(false)
  const [activePresetId, setActivePresetId] = useState<string>('unified-claude')
  const [readmeTab, setReadmeTab] = useState<ReadmeTab>('markdown')
  const [cardLinkTarget, setCardLinkTarget] = useState<CardLinkTarget>('repo')
  const [includeAppLinks, setIncludeAppLinks] = useState(false)
  const [appCountryOverrides, setAppCountryOverrides] = useState<Record<string, string>>({})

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

  const hasValidLiveIds = Boolean(parsedInput.artistId) || parsedInput.apps.length > 0
  const hasValidPlayIds = Boolean(parsedInput.playDeveloper) || parsedInput.playApps.length > 0
  const hasAnyExplicitInput = hasValidLiveIds || hasValidPlayIds
  const hasInvalidUsername =
    githubUsername.trim().length > 0 && !isValidGitHubUsername(githubUsername)
  const hasInvalidBranch = targetBranch.trim().length > 0 && !isValidBranchName(targetBranch.trim())

  const effectiveCountries = useMemo(() => {
    const activeUrlCountries = parsedInput.countries.filter(c => !dismissedUrlCountries.includes(c))
    const merged = Array.from(new Set([...activeUrlCountries, ...manualCountries])).slice(0, 5)
    return merged.length > 0 ? merged : ['us']
  }, [parsedInput.countries, dismissedUrlCountries, manualCountries])

  const effectivePlayCountry = manualPlayCountry ?? parsedInput.playCountry ?? 'us'
  const effectivePlayLang = manualPlayLang ?? parsedInput.playLang ?? 'en'

  const displayedCountries = useMemo(
    () => Array.from(new Set([...POPULAR_COUNTRIES, ...effectiveCountries])),
    [effectiveCountries]
  )

  const lookupKey = useMemo(() => {
    if (!hasValidLiveIds) return ''
    return JSON.stringify({
      artistId: parsedInput.artistId ?? '',
      apps: parsedInput.apps,
      countries: effectiveCountries,
    })
  }, [hasValidLiveIds, parsedInput.artistId, parsedInput.apps, effectiveCountries])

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
          setGithubLookupState({ username: normalizedGithubHandle, status: 'error', stats: null })
        })
    }, 400)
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

  const hasAnyActiveModule =
    Boolean(headerPreviewSvg) || wideStageCards.length > 0 || bentoGridCards.length > 0
  const isSingleNarrowCard =
    !headerPreviewSvg && wideStageCards.length === 0 && bentoGridCards.length === 1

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
      setIncludeMedia(false)
      setIncludeStoreCards(false)
      setTechStackInput(STACK_PRESETS.web)
      setActiveTab('web')
      return
    }
    if (mode === 'mobile-kit') {
      setIncludeHeader(true)
      setIncludeGitHubStats(true)
      setIncludeTechStack(true)
      setIncludeWebProjects(false)
      setIncludeMedia(false)
      setIncludeStoreCards(true)
      setActivePresetId('unified-claude')
      setCardMode('separate')
      setTechStackInput(STACK_PRESETS.mobile)
      setActiveTab('header')
      return
    }
    setIncludeHeader(false)
    setIncludeGitHubStats(false)
    setIncludeTechStack(false)
    setIncludeWebProjects(false)
    setIncludeMedia(false)
    setIncludeStoreCards(true)
    setActivePresetId('portfolio-dock')
    setCardMode('separate')
    setActiveTab('stores')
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
    }, 3600)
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
  }

  const activeKitPreset: 'mobile-kit' | 'all-dev' | 'store-only' | null =
    includeHeader &&
    includeGitHubStats &&
    includeTechStack &&
    includeStoreCards &&
    !includeWebProjects
      ? 'mobile-kit'
      : includeHeader && includeGitHubStats && includeTechStack && !includeStoreCards
        ? 'all-dev'
        : !includeHeader &&
            !includeGitHubStats &&
            !includeTechStack &&
            !includeWebProjects &&
            !includeMedia &&
            includeStoreCards
          ? 'store-only'
          : null

  const modules: Array<{
    id: ModuleTab
    label: string
    tag: string
    enabled: boolean
    toggle: () => void
  }> = [
    {
      id: 'header',
      label: t.moduleHeader,
      tag: '868×136',
      enabled: includeHeader,
      toggle: () => {
        setIncludeHeader(v => {
          if (!v) setActiveTab('header')
          return !v
        })
      },
    },
    {
      id: 'github',
      label: t.moduleGitHub,
      tag: 'GraphQL',
      enabled: includeGitHubStats,
      toggle: () => {
        setIncludeGitHubStats(v => {
          if (!v) setActiveTab('github')
          return !v
        })
      },
    },
    {
      id: 'stack',
      label: t.moduleStack,
      tag: 'Glass',
      enabled: includeTechStack,
      toggle: () => {
        setIncludeTechStack(v => {
          if (!v) setActiveTab('stack')
          return !v
        })
      },
    },
    {
      id: 'web',
      label: t.moduleWeb,
      tag: 'OG Card',
      enabled: includeWebProjects,
      toggle: () => {
        setIncludeWebProjects(v => {
          if (!v) setActiveTab('web')
          return !v
        })
      },
    },
    {
      id: 'media',
      label: t.moduleMedia,
      tag: 'Photo/CSS',
      enabled: includeMedia,
      toggle: () => {
        setIncludeMedia(v => {
          if (!v) setActiveTab('media')
          return !v
        })
      },
    },
    {
      id: 'stores',
      label: t.moduleStores,
      tag: 'iOS/Play',
      enabled: includeStoreCards,
      toggle: () => {
        setIncludeStoreCards(v => {
          if (!v) setActiveTab('stores')
          return !v
        })
      },
    },
  ]

  const isActiveModuleEnabled = modules.find(m => m.id === activeTab)?.enabled ?? false

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f7] text-[#1d1d1f]">
      {/* Single Clean Sticky Apple Studio Navbar */}
      <header className="studio-nav sticky top-0 z-30">
        <div className="mx-auto max-w-[1360px] h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <a
            href="#studio"
            className="inline-flex items-center gap-2.5 text-[#1d1d1f] no-underline shrink-0"
          >
            <svg width="24" height="24" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path
                d="M 17.92,1 L 46.08,1 C 57.3,1 63,6.7 63,17.92 L 63,46.08 C 63,57.3 57.3,63 46.08,63 L 17.92,63 C 6.7,63 1,57.3 1,46.08 L 1,17.92 C 1,6.7 6.7,1 17.92,1 Z"
                fill="#1d1d1f"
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
            <span className="font-display text-[16px] font-semibold tracking-[-0.3px] whitespace-nowrap">
              appstore-readme-stats
            </span>
          </a>

          {/* Center Kit Mode Segmented Switcher */}
          <div className="hidden md:flex items-center">
            <div className="apple-segmented" role="group" aria-label="Kit presets">
              <button
                type="button"
                id="kit-preset-mobile"
                aria-pressed={activeKitPreset === 'mobile-kit'}
                onClick={() => applyKitPreset('mobile-kit')}
                className={`apple-segmented-btn ${activeKitPreset === 'mobile-kit' ? 'apple-segmented-btn-active' : ''}`}
              >
                {t.kitPresetMobileKit}
              </button>
              <button
                type="button"
                id="kit-preset-all-dev"
                aria-pressed={activeKitPreset === 'all-dev'}
                onClick={() => applyKitPreset('all-dev')}
                className={`apple-segmented-btn ${activeKitPreset === 'all-dev' ? 'apple-segmented-btn-active' : ''}`}
              >
                {t.kitPresetAllDev}
              </button>
              <button
                type="button"
                id="kit-preset-store-only"
                aria-pressed={activeKitPreset === 'store-only'}
                onClick={() => applyKitPreset('store-only')}
                className={`apple-segmented-btn ${activeKitPreset === 'store-only' ? 'apple-segmented-btn-active' : ''}`}
              >
                {t.kitPresetStoreOnly}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              id="lang-toggle"
              onClick={() => setLang(prev => (prev === 'en' ? 'ko' : 'en'))}
              className="btn-secondary-pill !px-3 !py-1.5 !text-[12px]"
            >
              {lang === 'en' ? '한국어' : 'English'}
            </button>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex btn-secondary-pill !px-3 !py-1.5 !text-[12px]"
            >
              {t.ctaGitHub} ↗
            </a>
            <button
              type="button"
              id="jump-to-setup"
              onClick={handleJumpToSetup}
              className="btn-primary-pill !px-3.5 !py-1.5 !text-[12.5px]"
            >
              {t.jumpToSetup}
            </button>
          </div>
        </div>
      </header>

      <main id="studio" className="flex-1">
        {/* Compact Studio Header + Mobile Kit Preset Switcher */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-6 pb-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[26px] sm:text-[32px] font-semibold leading-[1.12] tracking-[-0.5px] text-[#1d1d1f]">
                {t.heroTitle}
              </h1>
              <p className="mt-1 text-[14.5px] text-[#6e6e73] max-w-[700px]">{t.heroLead}</p>
            </div>
            <div className="flex md:hidden">
              <div className="apple-segmented" role="group">
                <button
                  type="button"
                  onClick={() => applyKitPreset('mobile-kit')}
                  className={`apple-segmented-btn ${activeKitPreset === 'mobile-kit' ? 'apple-segmented-btn-active' : ''}`}
                >
                  {t.kitPresetMobileKit}
                </button>
                <button
                  type="button"
                  onClick={() => applyKitPreset('all-dev')}
                  className={`apple-segmented-btn ${activeKitPreset === 'all-dev' ? 'apple-segmented-btn-active' : ''}`}
                >
                  {t.kitPresetAllDev}
                </button>
                <button
                  type="button"
                  onClick={() => applyKitPreset('store-only')}
                  className={`apple-segmented-btn ${activeKitPreset === 'store-only' ? 'apple-segmented-btn-active' : ''}`}
                >
                  {t.kitPresetStoreOnly}
                </button>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copyToClipboard(workflowYaml, 'Workflow YAML')}
                className="btn-secondary-pill"
              >
                {t.copyYaml}
              </button>
              <button
                type="button"
                onClick={() => copyToClipboard(activeReadmeCode, 'README snippet')}
                className="btn-primary-pill"
              >
                {t.copySnippet}
              </button>
            </div>
          </div>
        </section>

        {/* Split-Pane Interactive Studio Workbench */}
        <section id="configure" className="mx-auto max-w-[1360px] px-4 sm:px-6 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-[410px_minmax(0,1fr)] gap-6 items-start">
            {/* LEFT PANE: Compact Apple Inspector */}
            <div className="flex flex-col gap-4">
              {/* 1. GitHub Handle + Branch Card */}
              <div className="studio-panel p-5 flex flex-col gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="github-username"
                      className="text-[12.5px] font-semibold text-[#1d1d1f]"
                    >
                      {t.usernameLabel}
                    </label>
                    {quickLinks.isReady && (
                      <a
                        href={quickLinks.profileRepoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-[11.5px] text-[#0066cc] no-underline hover:underline truncate max-w-[200px]"
                      >
                        {quickLinks.username}/{quickLinks.username} ↗
                      </a>
                    )}
                  </div>
                  <input
                    id="github-username"
                    type="text"
                    value={githubUsername}
                    onChange={e => setGithubUsername(e.target.value)}
                    placeholder={t.usernamePlaceholder}
                    aria-invalid={hasInvalidUsername}
                    className="apple-input h-[38px] px-3"
                  />
                  {hasInvalidUsername ? (
                    <p className="mt-1 text-[11.5px] text-[#b42318]">{t.invalidUsernameWarning}</p>
                  ) : (
                    <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.usernameHint}</p>
                  )}
                </div>

                <details className="border-t border-black/[0.07] pt-2.5 group">
                  <summary className="cursor-pointer select-none list-none flex items-center justify-between text-[12px] text-[#6e6e73] hover:text-[#1d1d1f]">
                    <span>
                      {t.advancedBranchToggle}:{' '}
                      <code className="font-mono text-[#1d1d1f]">
                        {targetBranch.trim() || 'appstore-stats'}
                      </code>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[11px] transition-transform group-open:rotate-180"
                    >
                      ▾
                    </span>
                  </summary>
                  <div className="mt-2.5">
                    <input
                      id="target-branch"
                      type="text"
                      value={targetBranch}
                      onChange={e => setTargetBranch(e.target.value)}
                      placeholder="appstore-stats"
                      aria-invalid={hasInvalidBranch}
                      className="apple-input h-[36px] px-3 font-mono text-[12.5px]"
                    />
                    <p
                      className={`mt-1 text-[11.5px] ${hasInvalidBranch ? 'text-[#b42318]' : 'text-[#6e6e73]'}`}
                    >
                      {hasInvalidBranch ? t.invalidBranchWarning : t.branchHint}
                    </p>
                  </div>
                </details>
              </div>

              {/* 2. Modules Selector Grid (6 Clean Tiles with iOS Switches) */}
              <div className="studio-panel p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13.5px] font-semibold text-[#1d1d1f]">
                    {t.kitModulesTitle}
                  </h2>
                  <span className="text-[11.5px] text-[#6e6e73]">
                    {modules.filter(m => m.enabled).length} / {modules.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {modules.map(mod => {
                    const isFocused = activeTab === mod.id
                    return (
                      <div
                        key={mod.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setActiveTab(mod.id)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setActiveTab(mod.id)
                          }
                        }}
                        className={`flex items-center justify-between gap-2 rounded-[12px] border px-3 py-2.5 cursor-pointer transition-all select-none ${
                          isFocused
                            ? 'border-[#0071e3] bg-[#0071e3]/[0.06]'
                            : mod.enabled
                              ? 'border-black/[0.11] bg-white hover:border-black/[0.22]'
                              : 'border-black/[0.07] bg-[#fafafc] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-semibold text-[#1d1d1f] truncate">
                            {mod.label}
                          </div>
                          <div className="text-[10.5px] text-[#6e6e73] font-mono">{mod.tag}</div>
                        </div>
                        <IosSwitch
                          id={`toggle-module-${mod.id}`}
                          checked={mod.enabled}
                          label={mod.label}
                          onToggle={mod.toggle}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* 3. Focused Active Module Inspector Panel */}
              <div className="studio-panel p-5 flex flex-col gap-4">
                {!isActiveModuleEnabled && (
                  <div className="flex items-center justify-between gap-3 rounded-[12px] bg-[#f5f5f7] px-3.5 py-2.5 text-[12px] text-[#6e6e73]">
                    <span>
                      {lang === 'ko'
                        ? '이 모듈이 꺼져 있습니다. 켜면 미리보기에 바로 반영됩니다.'
                        : 'This module is turned off. Enable it to include in your Bento kit.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => modules.find(m => m.id === activeTab)?.toggle()}
                      className="btn-primary-pill !px-3 !py-1 !text-[11.5px]"
                    >
                      {lang === 'ko' ? '켜기' : 'Enable'}
                    </button>
                  </div>
                )}

                {/* PROFILE HEADER INSPECTOR */}
                {activeTab === 'header' && (
                  <>
                    <div>
                      <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">
                        {t.profileCardTitle}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.profileCardDesc}</p>
                    </div>
                    <div className="flex flex-col gap-3">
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
                          className="apple-input h-[38px] px-3"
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
                          className="apple-input h-[38px] px-3"
                        />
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
                          className="apple-input h-[38px] px-3"
                        />
                      </div>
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
                          className="apple-input h-[38px] px-3"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/[0.07]">
                        <div>
                          <div className="text-[12.5px] font-semibold text-[#1d1d1f]">
                            {t.profileAvatarLabel}
                          </div>
                          <div className="text-[11.5px] text-[#6e6e73]">{t.profileAvatarDesc}</div>
                        </div>
                        <IosSwitch
                          id="profile-avatar-toggle"
                          checked={profileAvatar}
                          label={t.profileAvatarLabel}
                          onToggle={() => setProfileAvatar(v => !v)}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* GITHUB STATS INSPECTOR */}
                {activeTab === 'github' && (
                  <>
                    <div>
                      <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">
                        {t.githubCardTitle}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.githubCardDesc}</p>
                    </div>
                    <div className="rounded-[10px] bg-[#f5f5f7] px-3 py-2 text-[12px] text-[#6e6e73]">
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
                        className="apple-input h-[38px] px-3"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/[0.07]">
                      <div>
                        <div className="text-[12.5px] font-semibold text-[#1d1d1f]">
                          {t.githubPrivateLabel}
                        </div>
                        <div className="text-[11.5px] text-[#6e6e73]">{t.githubPrivateDesc}</div>
                      </div>
                      <IosSwitch
                        id="github-include-private"
                        checked={githubIncludePrivate}
                        label={t.githubPrivateLabel}
                        onToggle={() => setGithubIncludePrivate(v => !v)}
                      />
                    </div>
                    <div className="pt-2 border-t border-black/[0.07]">
                      <span className="block text-[12px] font-semibold text-[#1d1d1f] mb-2">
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
                              className={`option-chip px-3 py-1 ${active ? 'option-chip-selected' : ''}`}
                            >
                              {opt}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </>
                )}

                {/* TECH STACK INSPECTOR */}
                {activeTab === 'stack' && (
                  <>
                    <div>
                      <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">
                        {t.stackCardTitle}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.stackCardDesc}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTechStackInput(STACK_PRESETS.mobile)}
                        className="option-chip px-2.5 py-1 !text-[11.5px]"
                      >
                        {t.stackPresetMobile}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTechStackInput(STACK_PRESETS.web)}
                        className="option-chip px-2.5 py-1 !text-[11.5px]"
                      >
                        {t.stackPresetWeb}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTechStackInput(STACK_PRESETS.backend)}
                        className="option-chip px-2.5 py-1 !text-[11.5px]"
                      >
                        {t.stackPresetBackend}
                      </button>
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
                        rows={3}
                        value={techStackInput}
                        onChange={e => setTechStackInput(e.target.value)}
                        placeholder={STACK_PRESETS.mobile}
                        className="apple-input px-3 py-2 font-mono text-[12px] resize-y"
                      />
                      <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.stackInputHint}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="stack-title"
                          className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                        >
                          {t.stackTitleLabel}
                        </label>
                        <input
                          id="stack-title"
                          type="text"
                          value={stackTitle}
                          onChange={e => setStackTitle(e.target.value)}
                          placeholder={t.stackTitlePlaceholder}
                          className="apple-input h-[36px] px-3"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="stack-subtitle"
                          className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                        >
                          {t.stackSubtitleLabel}
                        </label>
                        <input
                          id="stack-subtitle"
                          type="text"
                          value={stackSubtitle}
                          onChange={e => setStackSubtitle(e.target.value)}
                          placeholder={t.stackSubtitlePlaceholder}
                          className="apple-input h-[36px] px-3"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* WEB PROJECTS (OG CARDS) INSPECTOR */}
                {activeTab === 'web' && (
                  <>
                    <div>
                      <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">
                        {t.webCardTitle}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.webCardDesc}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setWebProjectsInput(WEB_PRESETS.dual)
                          setWebLayout('card')
                        }}
                        className="option-chip px-2.5 py-1 !text-[11.5px]"
                      >
                        {t.webPresetDual}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWebProjectsInput(WEB_PRESETS.wide)
                          setWebLayout('wide')
                        }}
                        className="option-chip px-2.5 py-1 !text-[11.5px]"
                      >
                        {t.webPresetWide}
                      </button>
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
                        className="apple-input px-3 py-2 font-mono text-[12px] resize-y"
                      />
                      <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.webInputHint}</p>
                      {parsedWebState.invalid && (
                        <p className="mt-1 text-[11.5px] text-[#b42318]">{t.webInvalidWarning}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.07]">
                      <span className="text-[12px] font-semibold text-[#1d1d1f]">
                        {t.webLayoutLabel}
                      </span>
                      <div className="apple-segmented">
                        <button
                          type="button"
                          id="web-layout-card"
                          aria-pressed={webLayout === 'card'}
                          onClick={() => setWebLayout('card')}
                          className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${webLayout === 'card' ? 'apple-segmented-btn-active' : ''}`}
                        >
                          {t.webLayoutCard}
                        </button>
                        <button
                          type="button"
                          id="web-layout-wide"
                          aria-pressed={webLayout === 'wide'}
                          onClick={() => setWebLayout('wide')}
                          className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${webLayout === 'wide' ? 'apple-segmented-btn-active' : ''}`}
                        >
                          {t.webLayoutWide}
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* PHOTO / CAROUSEL INSPECTOR */}
                {activeTab === 'media' && (
                  <>
                    <div>
                      <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">
                        {t.mediaCardTitle}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.mediaCardDesc}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setMediaItemsInput(MEDIA_PRESETS.single)}
                        className="option-chip px-2.5 py-1 !text-[11.5px]"
                      >
                        {t.mediaPresetSingle}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMediaItemsInput(MEDIA_PRESETS.carousel)}
                        className="option-chip px-2.5 py-1 !text-[11.5px]"
                      >
                        {t.mediaPresetCarousel}
                      </button>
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
                        className="apple-input px-3 py-2 font-mono text-[12px] resize-y"
                      />
                      <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.mediaInputHint}</p>
                      {parsedMediaState.invalid && (
                        <p className="mt-1 text-[11.5px] text-[#b42318]">{t.mediaInvalidWarning}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.07]">
                      <span className="text-[12px] font-semibold text-[#1d1d1f]">
                        {t.mediaLayoutLabel}
                      </span>
                      <div className="apple-segmented">
                        <button
                          type="button"
                          id="media-layout-card"
                          aria-pressed={mediaLayout === 'card'}
                          onClick={() => setMediaLayout('card')}
                          className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${mediaLayout === 'card' ? 'apple-segmented-btn-active' : ''}`}
                        >
                          {t.mediaLayoutCard}
                        </button>
                        <button
                          type="button"
                          id="media-layout-wide"
                          aria-pressed={mediaLayout === 'wide'}
                          onClick={() => setMediaLayout('wide')}
                          className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${mediaLayout === 'wide' ? 'apple-segmented-btn-active' : ''}`}
                        >
                          {t.mediaLayoutWide}
                        </button>
                      </div>
                    </div>
                    {parsedMediaState.slides.length > 1 && (
                      <div className="flex items-center justify-between gap-2">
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
                          className="apple-input !w-[68px] h-[34px] px-2 text-center font-mono text-[12.5px]"
                        />
                      </div>
                    )}
                  </>
                )}

                {/* APP STORE & GOOGLE PLAY INSPECTOR */}
                {activeTab === 'stores' && (
                  <>
                    <div>
                      <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">{t.urlsLabel}</h3>
                      <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.urlsDesc}</p>
                    </div>
                    <div>
                      <textarea
                        id="appstore-urls"
                        rows={3}
                        value={urlInput}
                        onChange={e => setUrlInput(e.target.value)}
                        placeholder={
                          'https://apps.apple.com/us/app/claude-by-anthropic/id6473753684\nhttps://play.google.com/store/apps/details?id=com.anthropic.claude'
                        }
                        className="apple-input px-3 py-2 font-mono text-[12px] resize-y"
                      />
                      <div className="mt-1.5 text-[11.5px] space-y-0.5">
                        {lookupStatus === 'loading' && (
                          <span className="block text-[#6e6e73]">{t.fetchingLive}</span>
                        )}
                        {lookupStatus === 'loaded' && liveSummary && (
                          <span className="block text-[#0066cc] font-semibold">
                            {t.liveLoaded(
                              appStorePreviewSummary?.totalApps ?? primaryPreviewSummary.totalApps
                            )}
                          </span>
                        )}
                        {lookupStatus === 'error' && (
                          <span className="block text-[#b42318]">{lookupError}</span>
                        )}
                        {playDetectedParts.length > 0 && (
                          <span className="block text-[#0066cc] font-semibold">
                            {t.playDetected(playDetectedParts)}
                          </span>
                        )}
                        {parsedInput.unrecognized.length > 0 && (
                          <span className="block text-[#6e6e73]">
                            {t.ignoredLabel} {parsedInput.unrecognized.slice(0, 3).join(', ')}
                          </span>
                        )}
                      </div>
                    </div>

                    {showDualStoreOptions && (
                      <div className="pt-2.5 border-t border-black/[0.07] space-y-2.5">
                        <span className="block text-[12px] font-semibold text-[#1d1d1f]">
                          {t.cardModeLabel}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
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
                                className={`option-chip px-3 py-1 ${selected ? 'option-chip-selected' : ''}`}
                              >
                                {label}
                              </button>
                            )
                          })}
                        </div>
                        {cardMode !== 'separate' && (
                          <div>
                            <label
                              htmlFor="pair-apps"
                              className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                            >
                              {t.pairAppsLabel}{' '}
                              <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                            </label>
                            <input
                              id="pair-apps"
                              type="text"
                              value={pairAppsInput}
                              onChange={e => setPairAppsInput(e.target.value)}
                              placeholder={t.pairAppsPlaceholder}
                              className="apple-input h-[36px] px-3 font-mono text-[12px]"
                            />
                            {parsedPairAppsState.error && (
                              <p className="mt-1 text-[11.5px] text-[#b42318]">
                                {t.invalidPairAppsWarning}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {showAppStoreSection && (
                      <div className="pt-2.5 border-t border-black/[0.07]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[12px] font-semibold text-[#1d1d1f]">
                            {t.storefrontsLabel}
                          </span>
                          <span className="text-[11px] text-[#6e6e73]">
                            {t.storefrontsLimit(effectiveCountries.length)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {displayedCountries.map(code => {
                            const selected = effectiveCountries.includes(code)
                            return (
                              <button
                                key={code}
                                type="button"
                                id={`country-${code}`}
                                aria-pressed={selected}
                                onClick={() => toggleCountry(code)}
                                className={`option-chip h-[30px] px-3 uppercase ${selected ? 'option-chip-selected' : ''}`}
                              >
                                {code}
                              </button>
                            )
                          })}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5">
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
                            placeholder="ISO (FR)"
                            aria-label={t.customCountryAria}
                            className="apple-input !w-[86px] h-[32px] px-2.5 font-mono text-[12px] uppercase"
                          />
                          <button
                            type="button"
                            id="add-custom-country"
                            disabled={
                              effectiveCountries.length >= 5 ||
                              !/^[a-z]{2}$/i.test(customCountryInput.trim())
                            }
                            onClick={handleAddCustomCountry}
                            className="btn-secondary-pill !h-[32px] !px-3 !text-[12px]"
                          >
                            + {t.addCountryBtn}
                          </button>
                        </div>
                      </div>
                    )}

                    {showPlayStoreSection && (
                      <div className="pt-2.5 border-t border-black/[0.07] space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] font-semibold text-[#1d1d1f]">
                            {t.playRegionLabel}
                          </span>
                          <select
                            id="play-lang"
                            value={effectivePlayLang}
                            onChange={e => setManualPlayLang(e.target.value)}
                            aria-label={t.playLangLabel}
                            className="h-[28px] rounded-[8px] border border-black/[0.14] bg-[#fafafc] px-2 font-mono text-[11.5px] uppercase text-[#1d1d1f]"
                          >
                            {Array.from(new Set([...POPULAR_PLAY_LANGS, effectivePlayLang])).map(
                              code => (
                                <option key={code} value={code}>
                                  hl: {code}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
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
                                  className={`option-chip h-[30px] px-3 uppercase ${selected ? 'option-chip-selected' : ''}`}
                                >
                                  {code}
                                </button>
                              )
                            }
                          )}
                        </div>
                        {showSeparateCards && (
                          <div className="flex items-center justify-between gap-3 pt-1.5">
                            <span className="text-[12px] font-medium text-[#1d1d1f]">
                              {t.showDownloadsTitle}
                            </span>
                            <IosSwitch
                              id="show-downloads-toggle"
                              checked={showDownloads}
                              label={t.showDownloadsTitle}
                              onToggle={() => setShowDownloads(v => !v)}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-black/[0.07] space-y-2.5">
                      <div>
                        <label
                          htmlFor="custom-title"
                          className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                        >
                          {t.customTitleLabel}{' '}
                          <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                        </label>
                        <input
                          id="custom-title"
                          type="text"
                          maxLength={80}
                          value={customTitle}
                          onChange={e => setCustomTitle(e.target.value)}
                          placeholder={t.customTitlePlaceholder}
                          className="apple-input h-[36px] px-3"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="exclude-apps"
                          className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                        >
                          {t.excludeLabel}{' '}
                          <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                        </label>
                        <input
                          id="exclude-apps"
                          type="text"
                          value={excludeInput}
                          onChange={e => setExcludeInput(e.target.value)}
                          placeholder={t.excludePlaceholder}
                          className="apple-input h-[36px] px-3 font-mono text-[12px]"
                        />
                      </div>
                      <div>
                        <span className="block text-[12px] font-semibold text-[#1d1d1f] mb-1.5">
                          {t.hideFieldsLabel}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {HIDE_OPTIONS.map(opt => {
                            const active = hideOptions.includes(opt)
                            return (
                              <button
                                key={opt}
                                type="button"
                                id={`hide-${opt}`}
                                aria-pressed={active}
                                onClick={() => toggleHideOption(opt)}
                                className={`option-chip px-3 py-1 ${active ? 'option-chip-selected' : ''}`}
                              >
                                {opt}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* RIGHT PANE: Sticky Live Bento Canvas */}
            <div className="lg:sticky lg:top-[72px] flex flex-col gap-3">
              <div className="studio-panel overflow-hidden">
                {/* Inline Canvas Toolbar: Theme Swatches + Light/Dark README Surface Switch */}
                <div className="px-4 sm:px-5 py-3 border-b border-black/[0.07] bg-white flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {THEME_NAMES.map(themeName => {
                      const selected = selectedTheme === themeName
                      const swatchBg =
                        themeName === 'auto'
                          ? 'linear-gradient(135deg, #ffffff 50%, #0D1117 50%)'
                          : themeName === 'transparent'
                            ? 'repeating-conic-gradient(#d1d5db 0% 25%, #ffffff 0% 50%) 50% / 6px 6px'
                            : THEMES[themeName].bg
                      return (
                        <button
                          key={themeName}
                          type="button"
                          id={`theme-${themeName}`}
                          aria-pressed={selected}
                          onClick={() => handleSelectTheme(themeName)}
                          className={`option-chip inline-flex items-center gap-1.5 px-2.5 py-1 !text-[12px] ${selected ? 'option-chip-selected' : ''}`}
                        >
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                            style={{ background: swatchBg }}
                          />
                          <span>{getThemeLabel(themeName)}</span>
                        </button>
                      )
                    })}
                  </div>

                  <div
                    className="apple-segmented shrink-0"
                    role="group"
                    aria-label={t.previewSurfaceLabel}
                  >
                    <button
                      type="button"
                      id="surface-light"
                      aria-pressed={backdrop === 'light'}
                      onClick={() => setBackdrop('light')}
                      className={`apple-segmented-btn !text-[11.5px] !px-3 !py-1 ${backdrop === 'light' ? 'apple-segmented-btn-active' : ''}`}
                    >
                      {t.surfaceLight}
                    </button>
                    <button
                      type="button"
                      id="surface-dark"
                      aria-pressed={backdrop === 'dark'}
                      onClick={() => setBackdrop('dark')}
                      className={`apple-segmented-btn !text-[11.5px] !px-3 !py-1 ${backdrop === 'dark' ? 'apple-segmented-btn-active' : ''}`}
                    >
                      {t.surfaceDark}
                    </button>
                  </div>
                </div>

                {/* Live True-Scale Bento Preview Stage */}
                <div
                  className="px-4 sm:px-6 py-6 sm:py-8 flex flex-col items-center justify-center gap-3 transition-colors duration-200 min-h-[340px]"
                  style={{
                    backgroundColor: backdrop === 'dark' ? '#0D1117' : '#f5f5f7',
                  }}
                >
                  {!hasAnyActiveModule && (
                    <p className="text-[13.5px] text-[#6e6e73] py-12 text-center">
                      {t.emptyKitHint}
                    </p>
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
                        isSingleNarrowCard
                          ? 'w-full max-w-[495px]'
                          : 'w-full max-w-[868px] grid grid-cols-1 md:grid-cols-2 gap-3 items-start'
                      }
                    >
                      {bentoGridCards.map(card => (
                        <div
                          key={card.id}
                          className="svg-stage w-full"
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
                    <div className="mt-1 w-full max-w-[868px] flex flex-wrap items-center justify-center gap-1.5">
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
                            }}
                          >
                            {entry.label} ↗
                          </kbd>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compact Canvas Footer Bar */}
                <div className="px-4 sm:px-5 py-3 border-t border-black/[0.07] bg-white flex flex-wrap items-center justify-between gap-3">
                  {includeStoreCards && !hasAnyExplicitInput ? (
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="sample-preset-select"
                        className="text-[12px] font-medium text-[#6e6e73]"
                      >
                        {lang === 'ko' ? '스토어 예시' : 'Store Sample'}
                      </label>
                      <select
                        id="sample-preset-select"
                        value={activePresetId}
                        onChange={e => {
                          const next = SAMPLE_PRESETS.find(p => p.id === e.target.value)
                          if (next) {
                            setActivePresetId(next.id)
                            if (next.sampleCardMode) setCardMode(next.sampleCardMode)
                          }
                        }}
                        className="h-[30px] rounded-[8px] border border-black/[0.14] bg-[#fafafc] px-2.5 text-[12px] font-medium text-[#1d1d1f] outline-none cursor-pointer"
                      >
                        {SAMPLE_PRESETS.map(preset => (
                          <option key={preset.id} value={preset.id}>
                            {preset.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <span className="text-[12px] text-[#6e6e73]">{t.heroCaption}</span>
                  )}

                  {includeStoreCards && (
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] text-[#6e6e73]">{t.coldStartTitle}</span>
                      <IosSwitch
                        id="cold-start-toggle"
                        checked={simulateColdStart}
                        label={t.coldStartTitle}
                        onToggle={() => setSimulateColdStart(v => !v)}
                      />
                    </div>
                  )}
                </div>
              </div>

              {includeStoreCards && hasValidPlayIds && (
                <p role="note" className="text-[12px] text-[#6e6e73] px-1">
                  {t.playCorsNotice}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Clean 3-Step Setup Section */}
        <section id="install" className="border-t border-black/[0.08] bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
              <div>
                <h2 className="font-display text-[26px] sm:text-[32px] font-semibold leading-[1.15] tracking-[-0.4px] text-[#1d1d1f]">
                  {t.installTitle}
                </h2>
                <p className="mt-1 text-[14.5px] text-[#6e6e73]">{t.installSubtitle}</p>
              </div>
              {!quickLinks.isReady && (
                <p className="text-[12.5px] text-[#0066cc] font-medium">{t.usernameReminder}</p>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* Step 1: Workflow YAML */}
              <div className="studio-panel p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[16px] font-semibold text-[#1d1d1f]">{t.step1Title}</h3>
                    <p className="mt-1 text-[13px] text-[#6e6e73] leading-relaxed">{t.step1Desc}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {quickLinks.isReady ? (
                    <a
                      href={quickLinks.createWorkflowUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary-pill"
                    >
                      {t.step1Link}
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title={t.usernameReminder}
                      className="btn-primary-pill"
                    >
                      {t.step1Link}
                    </button>
                  )}
                  <button
                    type="button"
                    id="copy-workflow"
                    onClick={() => copyToClipboard(workflowYaml, 'Workflow YAML')}
                    className="btn-secondary-pill"
                  >
                    {t.copyYaml}
                  </button>
                </div>
                <pre className="code-scroll m-0 flex-1 overflow-x-auto rounded-[12px] bg-[#161b22] p-4 font-mono text-[12px] leading-relaxed text-[#e6edf3]">
                  <code>{workflowYaml}</code>
                </pre>
              </div>

              {/* Step 3: README Embed */}
              <div className="studio-panel p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[16px] font-semibold text-[#1d1d1f]">{t.step3Title}</h3>
                    <p className="mt-1 text-[13px] text-[#6e6e73] leading-relaxed">{t.step3Desc}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    id="copy-readme"
                    onClick={() => copyToClipboard(activeReadmeCode, 'README snippet')}
                    className="btn-primary-pill"
                  >
                    {t.copySnippet}
                  </button>
                  {quickLinks.isReady && (
                    <a
                      href={quickLinks.editReadmeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary-pill"
                    >
                      {t.step3Link}
                    </a>
                  )}
                </div>

                {/* Embed Mode Segmented Control */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="apple-segmented" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      id="tab-markdown"
                      aria-selected={readmeTab === 'markdown'}
                      onClick={() => setReadmeTab('markdown')}
                      className={`apple-segmented-btn !text-[12px] ${readmeTab === 'markdown' ? 'apple-segmented-btn-active' : ''}`}
                    >
                      {t.tabMarkdown}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      id="tab-picture"
                      aria-selected={readmeTab === 'picture'}
                      onClick={() => setReadmeTab('picture')}
                      className={`apple-segmented-btn !text-[12px] ${readmeTab === 'picture' ? 'apple-segmented-btn-active' : ''}`}
                    >
                      {t.tabPicture}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      id="tab-side-by-side"
                      aria-selected={readmeTab === 'side-by-side'}
                      onClick={() => setReadmeTab('side-by-side')}
                      className={`apple-segmented-btn !text-[12px] ${readmeTab === 'side-by-side' ? 'apple-segmented-btn-active' : ''}`}
                    >
                      {t.tabSideBySide}
                    </button>
                  </div>
                </div>

                {readmeTab === 'picture' && (
                  <p className="rounded-[10px] bg-[#0066cc]/[0.07] px-3 py-2 text-[12px] text-[#0055b3]">
                    {t.pictureWorkflowWarning(workflowThemes.join(','))}
                  </p>
                )}

                {includeStoreCards && (
                  <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#6e6e73]">
                    <div className="flex items-center gap-1.5">
                      <span>{t.cardLinkLabel}</span>
                      <button
                        type="button"
                        onClick={() => setCardLinkTarget('repo')}
                        className={`option-chip px-2.5 py-0.5 !text-[11.5px] ${cardLinkTarget === 'repo' ? 'option-chip-selected' : ''}`}
                      >
                        {t.cardLinkRepo}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCardLinkTarget('appstore')}
                        className={`option-chip px-2.5 py-0.5 !text-[11.5px] ${cardLinkTarget === 'appstore' ? 'option-chip-selected' : ''}`}
                      >
                        {t.cardLinkAppStore}
                      </button>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                      <span>{t.includeAppLinksLabel}</span>
                      <IosSwitch
                        id="include-app-links"
                        checked={includeAppLinks}
                        label={t.includeAppLinksLabel}
                        onToggle={() => setIncludeAppLinks(v => !v)}
                      />
                    </div>
                  </div>
                )}

                {includeStoreCards &&
                  includeAppLinks &&
                  effectiveCountries.length > 1 &&
                  appStoreChipLinks.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6e6e73]">
                      <span>{t.appLinkStoreLabel}</span>
                      {appStoreChipLinks.map(entry => (
                        <label
                          key={entry.trackId}
                          className="inline-flex items-center gap-1 rounded-[8px] border border-black/[0.12] px-2 py-0.5"
                        >
                          <span className="max-w-[110px] truncate text-[#1d1d1f]">
                            {entry.label}
                          </span>
                          <select
                            value={entry.country}
                            onChange={e =>
                              setAppCountryOverrides(prev => ({
                                ...prev,
                                [entry.trackId]: e.target.value,
                              }))
                            }
                            className="bg-transparent font-mono text-[11px] uppercase text-[#0066cc] outline-none cursor-pointer"
                          >
                            {effectiveCountries.map(code => (
                              <option key={code} value={code}>
                                {code}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </div>
                  )}

                <pre className="code-scroll m-0 flex-1 overflow-x-auto rounded-[12px] bg-[#161b22] p-4 font-mono text-[12px] leading-relaxed text-[#e6edf3]">
                  <code>{activeReadmeCode}</code>
                </pre>
              </div>
            </div>

            {/* Step 2: Compact Full-Width Run & Permissions Strip */}
            <div className="mt-6 studio-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-[14.5px] font-semibold text-[#1d1d1f]">{t.step2Title}</h3>
                <p className="text-[12.5px] text-[#6e6e73] leading-relaxed">{t.step2Desc}</p>
                <p className="text-[12px] text-[#6e6e73]">{t.step2Note}</p>
              </div>
              {quickLinks.isReady && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={quickLinks.actionsTabUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary-pill !text-[12px]"
                  >
                    {t.step2ActionsLink}
                  </a>
                  <a
                    href={quickLinks.permissionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary-pill !text-[12px]"
                  >
                    {t.step2PermsLink}
                  </a>
                </div>
              )}
            </div>

            {/* Compact Collapsible FAQ */}
            <div className="mt-10 studio-panel p-5 sm:p-6">
              <h3 className="text-[15.5px] font-semibold text-[#1d1d1f] mb-3">{t.faqTitle}</h3>
              <div className="divide-y divide-black/[0.07]">
                {t.faqs.map(faq => (
                  <details key={faq.q} className="py-3 first:pt-0 last:pb-0 group">
                    <summary className="cursor-pointer select-none list-none flex items-center justify-between gap-4 text-[13.5px] font-medium text-[#1d1d1f]">
                      <span>{faq.q}</span>
                      <span
                        aria-hidden="true"
                        className="text-[#6e6e73] text-[12px] transition-transform group-open:rotate-180"
                      >
                        ▾
                      </span>
                    </summary>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#6e6e73]">{faq.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-black/[0.08] bg-[#f5f5f7] py-6 px-4 sm:px-6 text-[12px] text-[#6e6e73]">
        <div className="mx-auto max-w-[1360px] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            {t.footerLeftPrefix}{' '}
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[#1d1d1f] font-medium no-underline hover:underline"
            >
              SeungJin051
            </a>
          </div>
          <div className="max-w-[680px] sm:text-right">{t.footerRight}</div>
        </div>
      </footer>

      {/* Crisp Floating Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-full bg-[#1d1d1f] text-white px-4 py-2 text-[13px] font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  )
}
