import { useEffect, useMemo, useState } from 'react'
import { renderCard } from '@/card/renderCard'
import { renderGitHubStatsCard } from '@/card/renderGitHubStats'
import { renderMediaCard } from '@/card/renderMediaCard'
import { renderOssContributionsCard } from '@/card/renderOssContributions'
import { renderProfileHeaderCard } from '@/card/renderProfileHeader'
import { renderTechStackCard } from '@/card/renderTechStack'
import { renderWebProjectCard } from '@/card/renderWebProjectCard'
import {
  fetchOssContributionsViaRest,
  type OssContributionsSummary,
} from '@/services/github/contributions'
import { fetchGitHubStatsViaRest, type GitHubStatsSummary } from '@/services/github/fetcher'
import {
  normalizeGitHubHandle,
  type GitHubHideOption,
  type OssSortOption,
} from '@/services/github/schema'
import { recomputeSummaryFromApps } from '@/services/itunes/aggregator'
import { MAX_EXCLUDE_APPS_INPUT, type HideOption } from '@/services/itunes/schema'
import { parseMediaItems, type MediaSlideInput } from '@/services/media/schema'
import { buildTechStackData } from '@/services/profile/schema'
import { resolveStoreKind, type PortfolioSummary } from '@/services/types'
import {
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
import { getThemeAppearance, type ThemeName } from '@/themes'
import { BentoPreviewCanvas, type BackdropMode } from './components/BentoPreviewCanvas'
import {
  InspectorPanel,
  POPULAR_COUNTRIES,
  STACK_PRESETS,
  WEB_PRESETS,
  type ModuleItem,
  type ModuleTab,
} from './components/InspectorPanel'
import { SetupSection, type ReadmeTab } from './components/SetupSection'
import { StudioHeader } from './components/StudioHeader'
import { PLAYGROUND_COPY, type PlaygroundLang } from './i18n'
import { lookupPortfolioInBrowser } from './liveLookup'
import {
  buildPlayStorePreviewSummary,
  SAMPLE_GITHUB_STATS,
  SAMPLE_OSS_CONTRIBUTIONS,
  SAMPLE_PRESETS,
  type SamplePreset,
} from './presets'
import {
  buildGitHubQuickLinks,
  generateReadmeMarkdownSnippet,
  generateReadmePictureSnippet,
  generateSideBySideSnippet,
  generateWorkflowYaml,
  isValidGitHubUsername,
  packBentoRows,
  REPO_URL,
  resolveAppLinkEntries,
  type CardLinkTarget,
} from './snippets'
import { downloadSvgFile, processLocalImageFile, useMediaImageDimensions } from './mediaUpload'
import {
  normalizeWebProjectUrl,
  serializeWebProjectItems,
  useWebFaviconPreview,
  useWebPreviewMetadata,
} from './webIconPreview'

function applyColdStartSimulation(
  summary: PortfolioSummary,
  simulateColdStart: boolean
): PortfolioSummary {
  if (!simulateColdStart) return summary
  return {
    ...summary,
    totalRatings: 2,
    weightedRating: 0,
    apps: summary.apps.map(app => ({ ...app, totalRatings: 1, weightedRating: 0 })),
  }
}

export function App() {
  const [lang, setLang] = useState<PlaygroundLang>('en')
  const [activeTab, setActiveTab] = useState<ModuleTab>('header')

  // Apple Bento README Kit module toggles (default: balanced 2-column Mobile + Bento kit)
  const [includeHeader, setIncludeHeader] = useState(true)
  const [includeGitHubStats, setIncludeGitHubStats] = useState(true)
  const [includeOssContributions, setIncludeOssContributions] = useState(false)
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

  // Open Source Contributions fields
  const [ossTitle, setOssTitle] = useState('')
  const [ossInclude, setOssInclude] = useState('')
  const [ossExclude, setOssExclude] = useState('')
  const [ossSort, setOssSort] = useState<OssSortOption>('stars')
  const [ossLookupState, setOssLookupState] = useState<{
    key: string
    status: 'loaded' | 'error'
    summary: OssContributionsSummary | null
  } | null>(null)

  // Tech Stack fields
  const [techStackInput, setTechStackInput] = useState<string>(STACK_PRESETS.mobile)
  const [stackTitle, setStackTitle] = useState('')
  const [stackSubtitle, setStackSubtitle] = useState('')

  // Photo / Carousel fields (start empty with no dummy photo prefilled)
  const [mediaItemsInput, setMediaItemsInput] = useState<string>('')
  const [mediaLayout, setMediaLayout] = useState<'card' | 'wide'>('wide')
  const [mediaInterval, setMediaInterval] = useState<number>(4)
  const [localMediaMap, setLocalMediaMap] = useState<
    Record<string, { dataUri: string; byteSize: number; width: number; height: number }>
  >({})
  const [mediaUploading, setMediaUploading] = useState(false)
  const [mediaUploadError, setMediaUploadError] = useState<string | null>(null)

  // Web Projects (Apple OG Share Cards) fields
  const [webItems, setWebItems] = useState<WebProjectInputItem[]>(() =>
    parseWebProjectItems(WEB_PRESETS.dual)
  )
  const [webLayout, setWebLayout] = useState<WebProjectLayout>('card')
  const [webAddError, setWebAddError] = useState<string | null>(null)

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
  const [cardMode, setCardMode] = useState<CardMode>('unified')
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
      : { ...presetPlayBase, countriesQueried: [effectivePlayCountry] }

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

  const ossIncludeList = useMemo(
    () =>
      ossInclude
        .split(/[\s,]+/)
        .map(s => s.trim().toLowerCase())
        .filter(Boolean),
    [ossInclude]
  )

  const ossExcludeList = useMemo(
    () =>
      ossExclude
        .split(/[\s,]+/)
        .map(s => s.trim().toLowerCase())
        .filter(Boolean),
    [ossExclude]
  )

  const ossLookupKey = useMemo(() => {
    if (!includeOssContributions || !normalizedGithubHandle) return ''
    return normalizedGithubHandle.toLowerCase()
  }, [includeOssContributions, normalizedGithubHandle])

  useEffect(() => {
    if (!ossLookupKey || !normalizedGithubHandle) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      fetchOssContributionsViaRest(normalizedGithubHandle, {
        sort: 'stars',
        maxRepos: 12,
      })
        .then(summary => {
          if (cancelled) return
          setOssLookupState({ key: ossLookupKey, status: 'loaded', summary })
        })
        .catch(() => {
          if (cancelled) return
          setOssLookupState({ key: ossLookupKey, status: 'error', summary: null })
        })
    }, 420)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [ossLookupKey, normalizedGithubHandle])

  const activeOssLookup =
    ossLookupKey && ossLookupState?.key === ossLookupKey ? ossLookupState : null
  const ossLookupStatus: 'idle' | 'loading' | 'loaded' | 'error' = !ossLookupKey
    ? 'idle'
    : activeOssLookup
      ? activeOssLookup.status
      : 'loading'
  const liveOssSummary = activeOssLookup?.summary ?? null

  const ossCandidateRepos = useMemo(() => {
    const baseRepos = liveOssSummary ? liveOssSummary.repos : SAMPLE_OSS_CONTRIBUTIONS.repos
    return [...baseRepos].sort((a, b) => {
      if (ossSort === 'prs') {
        if (b.mergedPRs !== a.mergedPRs) return b.mergedPRs - a.mergedPRs
        if (b.stars !== a.stars) return b.stars - a.stars
      } else {
        if (b.stars !== a.stars) return b.stars - a.stars
        if (b.mergedPRs !== a.mergedPRs) return b.mergedPRs - a.mergedPRs
      }
      return a.nameWithOwner.localeCompare(b.nameWithOwner)
    })
  }, [liveOssSummary, ossSort])

  const effectiveOssSummary = useMemo<OssContributionsSummary>(() => {
    const base = liveOssSummary ?? {
      ...SAMPLE_OSS_CONTRIBUTIONS,
      username: normalizedGithubHandle || SAMPLE_OSS_CONTRIBUTIONS.username,
    }
    const isFiltered = ossIncludeList.length > 0 || ossExcludeList.length > 0
    const filteredRepos = ossCandidateRepos.filter(r => {
      const slugLower = r.nameWithOwner.toLowerCase()
      const ownerLower = r.owner.toLowerCase()
      const matchesInclude =
        ossIncludeList.length === 0 ||
        ossIncludeList.includes(slugLower) ||
        ossIncludeList.includes(ownerLower)
      const matchesExclude =
        ossExcludeList.includes(slugLower) || ossExcludeList.includes(ownerLower)
      return matchesInclude && !matchesExclude
    })
    return {
      ...base,
      totalRepos: isFiltered ? filteredRepos.length : base.totalRepos,
      totalMergedPRs: isFiltered
        ? filteredRepos.reduce((sum, r) => sum + r.mergedPRs, 0)
        : base.totalMergedPRs,
      repos: filteredRepos.slice(0, 4),
    }
  }, [liveOssSummary, ossCandidateRepos, ossIncludeList, ossExcludeList, normalizedGithubHandle])

  const ossPreviewSvg = useMemo(() => {
    if (!includeOssContributions) return null
    return renderOssContributionsCard(effectiveOssSummary, {
      theme: selectedTheme,
      colorScheme: backdrop,
      title: ossTitle.trim() || undefined,
      allowExternalIcons: true,
    })
  }, [includeOssContributions, effectiveOssSummary, selectedTheme, backdrop, ossTitle])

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

  const mediaUrls = useMemo(
    () => (includeMedia ? parsedMediaState.slides.map(s => s.src) : []),
    [includeMedia, parsedMediaState.slides]
  )
  const remoteMediaDims = useMediaImageDimensions(mediaUrls)

  const resolvedMediaSlides = useMemo(
    () =>
      parsedMediaState.slides.map(slide => {
        const local = localMediaMap[slide.src]
        const dims = local ?? remoteMediaDims[slide.src]
        return {
          ...slide,
          imageDataUri: local?.dataUri,
          imageWidth: dims?.width,
          imageHeight: dims?.height,
        }
      }),
    [parsedMediaState.slides, localMediaMap, remoteMediaDims]
  )

  const localMediaEntries = useMemo(
    () => Object.entries(localMediaMap).map(([repoPath, entry]) => ({ repoPath, ...entry })),
    [localMediaMap]
  )

  const canDownloadMediaSvg =
    resolvedMediaSlides.length > 0 &&
    resolvedMediaSlides.every(slide => Boolean(slide.imageDataUri))

  const mediaPreviewSvg = useMemo(() => {
    if (!includeMedia || resolvedMediaSlides.length === 0) return null
    return renderMediaCard(
      {
        layout: mediaLayout,
        intervalSec: mediaInterval,
        slides: resolvedMediaSlides,
      },
      {
        theme: selectedTheme,
        colorScheme: backdrop,
        allowExternalIcons: true,
      }
    )
  }, [includeMedia, resolvedMediaSlides, mediaLayout, mediaInterval, selectedTheme, backdrop])

  const webProjectsInput = useMemo(() => serializeWebProjectItems(webItems), [webItems])

  const webProjectUrls = useMemo(
    () => (includeWebProjects ? webItems.map(item => item.url) : []),
    [includeWebProjects, webItems]
  )
  const webFavicons = useWebFaviconPreview(webProjectUrls)
  const webPreviewMeta = useWebPreviewMetadata(webProjectUrls)

  const hasCustomWebWithoutImage =
    includeWebProjects &&
    webItems.some(item => !item.image && webPreviewMeta[item.url]?.status === 'fallback')

  const webPreviewCards = useMemo(() => {
    if (!includeWebProjects || webItems.length === 0) return []
    return webItems.map((item, idx) => {
      const domain = extractDisplayDomain(item.url)
      const liveMeta = webPreviewMeta[item.url]
      let origin: string
      try {
        origin = new URL(item.url).origin
      } catch {
        origin = ''
      }
      const fallbackDesc =
        liveMeta?.status === 'loading'
          ? lang === 'ko'
            ? '사이트 정보를 불러오는 중…'
            : 'Loading site metadata…'
          : lang === 'ko'
            ? 'GitHub Actions 실행 시 실제 OG 제목·설명·이미지가 자동 반영됩니다.'
            : 'OG title, description, and preview image auto-fill on GitHub Actions.'

      return {
        id: `web-${idx + 1}`,
        url: item.url,
        svg: renderWebProjectCard(
          {
            url: item.url,
            domain,
            siteName: liveMeta?.siteName,
            title: item.title || liveMeta?.title || domain,
            description: item.description ?? liveMeta?.description ?? fallbackDesc,
            ogImageUrl:
              (item.image && /^https:\/\//i.test(item.image) ? item.image : undefined) ??
              liveMeta?.ogImageUrl,
            faviconUrl: liveMeta?.faviconUrl ?? (origin ? webFavicons[origin] : undefined),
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
  }, [
    includeWebProjects,
    webItems,
    webPreviewMeta,
    webFavicons,
    webLayout,
    selectedTheme,
    backdrop,
    lang,
  ])

  const showUnifiedCard =
    includeStoreCards &&
    showDualStoreOptions &&
    (cardMode === 'unified' || cardMode === 'both') &&
    Boolean(unifiedPreviewSvg)
  const showSeparateCards =
    includeStoreCards && (!showDualStoreOptions || cardMode === 'separate' || cardMode === 'both')

  const isWideMediaGallery = mediaLayout === 'wide'
  const isWideWebCards = webLayout === 'wide'

  const bentoGridRows = useMemo(() => {
    type StageCard = { id: string; svg: string }
    const devCompact: StageCard[] = []
    if (githubPreviewSvg) devCompact.push({ id: 'github', svg: githubPreviewSvg })
    if (ossPreviewSvg) devCompact.push({ id: 'oss', svg: ossPreviewSvg })
    if (techStackPreviewSvg) devCompact.push({ id: 'stack', svg: techStackPreviewSvg })

    let storePair: [StageCard, StageCard] | undefined
    const storeSingles: StageCard[] = []
    if (showUnifiedCard && unifiedPreviewSvg) {
      storeSingles.push({ id: 'unified', svg: unifiedPreviewSvg })
    }
    if (showSeparateCards && appStorePreviewSvg && playStorePreviewSvg) {
      storePair = [
        { id: 'appstore', svg: appStorePreviewSvg },
        { id: 'playstore', svg: playStorePreviewSvg },
      ]
    } else {
      if (showSeparateCards && appStorePreviewSvg) {
        storeSingles.push({ id: 'appstore', svg: appStorePreviewSvg })
      }
      if (showSeparateCards && playStorePreviewSvg) {
        storeSingles.push({ id: 'playstore', svg: playStorePreviewSvg })
      }
    }

    const webCards: StageCard[] = !isWideWebCards
      ? webPreviewCards.map(wc => ({ id: wc.id, svg: wc.svg }))
      : []

    const mediaCards: StageCard[] =
      mediaPreviewSvg && !isWideMediaGallery ? [{ id: 'media', svg: mediaPreviewSvg }] : []

    return packBentoRows({
      devCompact,
      storePair,
      storeSingles,
      webCards,
      mediaCards,
    })
  }, [
    githubPreviewSvg,
    ossPreviewSvg,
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
      for (const wc of webPreviewCards) cards.push({ id: `${wc.id}-wide`, svg: wc.svg })
    }
    return cards
  }, [mediaPreviewSvg, isWideMediaGallery, isWideWebCards, webPreviewCards])

  const hasAnyActiveModule =
    Boolean(headerPreviewSvg) || wideStageCards.length > 0 || bentoGridRows.length > 0
  const isSingleNarrowCard =
    !headerPreviewSvg &&
    wideStageCards.length === 0 &&
    bentoGridRows.length === 1 &&
    bentoGridRows[0]!.length === 1

  const workflowThemes = useMemo<ThemeName[]>(() => {
    if (readmeTab === 'picture') {
      if (selectedTheme !== 'auto' && selectedTheme !== 'transparent') {
        return getThemeAppearance(selectedTheme) === 'dark'
          ? ['apple-light', selectedTheme]
          : [selectedTheme, 'github-dark']
      }
      return ['apple-light', 'github-dark']
    }
    return [selectedTheme]
  }, [readmeTab, selectedTheme])

  const activeAppCountryOverrides = useMemo(() => {
    const filtered: Record<string, string> = {}
    for (const [trackId, code] of Object.entries(appCountryOverrides)) {
      if (effectiveCountries.includes(code)) filtered[trackId] = code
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
      includeOssContributions,
      ossTitle,
      ossInclude,
      ossExclude,
      ossSort,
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
      appCountries: { ...parsedInput.appCountries, ...activeAppCountryOverrides },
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
    includeOssContributions,
    ossTitle,
    ossInclude,
    ossExclude,
    ossSort,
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
    if (parsedInput.playDeveloper) parts.push(`dev: ${parsedInput.playDeveloper}`)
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
    if (appearance === 'dark') setBackdrop('dark')
    else if (appearance === 'light') setBackdrop('light')
  }

  function toggleHideOption(opt: HideOption) {
    setHideOptions(prev =>
      prev.includes(opt) ? prev.filter(item => item !== opt) : [...prev, opt]
    )
  }

  function toggleGithubHide(opt: GitHubHideOption) {
    setGithubHide(prev => (prev.includes(opt) ? prev.filter(item => item !== opt) : [...prev, opt]))
  }

  function handleToggleOssRepo(nameWithOwner: string) {
    const targetLower = nameWithOwner.toLowerCase()
    const currentKept = ossCandidateRepos
      .filter(r => {
        const slug = r.nameWithOwner.toLowerCase()
        const owner = r.owner.toLowerCase()
        const inc =
          ossIncludeList.length === 0 ||
          ossIncludeList.includes(slug) ||
          ossIncludeList.includes(owner)
        const exc = ossExcludeList.includes(slug) || ossExcludeList.includes(owner)
        return inc && !exc
      })
      .map(r => r.nameWithOwner)

    const isCurrentlyKept = currentKept.some(s => s.toLowerCase() === targetLower)
    const nextKept = isCurrentlyKept
      ? currentKept.filter(s => s.toLowerCase() !== targetLower)
      : [...currentKept, nameWithOwner]

    if (nextKept.length === 0 || nextKept.length >= ossCandidateRepos.length) {
      setOssInclude('')
    } else {
      setOssInclude(nextKept.join(', '))
    }
    if (!isCurrentlyKept && ossExcludeList.includes(targetLower)) {
      setOssExclude(
        ossExclude
          .split(/[\s,]+/)
          .filter(s => s.trim() && s.trim().toLowerCase() !== targetLower)
          .join(', ')
      )
    }
  }

  function handleResetOssSelection() {
    setOssInclude('')
    setOssExclude('')
  }

  function toggleCountry(code: string) {
    const normalized = code.toLowerCase()
    if (effectiveCountries.includes(normalized)) {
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

  function handleSelectSamplePreset(preset: SamplePreset) {
    setActivePresetId(preset.id)
    if (preset.sampleCardMode) {
      setCardMode(preset.sampleCardMode === 'both' ? 'unified' : preset.sampleCardMode)
    }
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

  async function handleUploadMediaFiles(files: FileList | File[]) {
    const fileArray = Array.from(files).slice(0, 4)
    if (fileArray.length === 0) return

    setMediaUploading(true)
    setMediaUploadError(null)
    try {
      const nextEntries = { ...localMediaMap }
      const existingLines = mediaItemsInput
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean)

      const newLines = [...existingLines]

      for (let i = 0; i < fileArray.length; i++) {
        if (newLines.length >= 4) break
        const processed = await processLocalImageFile(fileArray[i]!, newLines.length, mediaLayout)
        let uniquePath = processed.repoPath
        let suffix = 2
        while (nextEntries[uniquePath]) {
          uniquePath = processed.repoPath.replace(/\.jpg$/i, `-${suffix}.jpg`)
          suffix += 1
        }
        nextEntries[uniquePath] = {
          dataUri: processed.dataUri,
          byteSize: processed.byteSize,
          width: processed.width,
          height: processed.height,
        }
        newLines.push(uniquePath)
      }

      setLocalMediaMap(nextEntries)
      setMediaItemsInput(newLines.slice(0, 4).join('\n'))
      setIncludeMedia(true)
      setActiveTab('media')
    } catch (err) {
      setMediaUploadError(err instanceof Error ? err.message : 'Failed to read image file')
    } finally {
      setMediaUploading(false)
    }
  }

  function handleRemoveLocalMedia(repoPath: string) {
    setLocalMediaMap(prev => {
      const next = { ...prev }
      delete next[repoPath]
      return next
    })
    setMediaItemsInput(prev =>
      prev
        .split(/\r?\n/)
        .filter(line => !line.trim().startsWith(repoPath))
        .join('\n')
    )
  }

  function handleDownloadMediaSvg() {
    if (!canDownloadMediaSvg) return
    const standaloneSvg = renderMediaCard(
      {
        layout: mediaLayout,
        intervalSec: mediaInterval,
        slides: resolvedMediaSlides,
      },
      {
        theme: selectedTheme,
        colorScheme: selectedTheme === 'auto' ? 'auto' : backdrop,
        allowExternalIcons: false,
      }
    )
    const filename = `media-${selectedTheme}.svg`
    downloadSvgFile(standaloneSvg, filename)
    showToast(`${filename} ${lang === 'ko' ? '다운로드됨' : 'downloaded'}`)
  }

  function handleAddWebUrls(raw: string): boolean {
    const tokens = raw
      .split(/[\r\n,\s]+/)
      .map(s => s.trim())
      .filter(Boolean)
    const normalized = tokens.map(normalizeWebProjectUrl).filter((u): u is string => Boolean(u))

    if (normalized.length === 0) {
      setWebAddError(t.webInvalidWarning)
      return false
    }

    setWebAddError(null)
    setWebItems(prev => {
      const isOnlySamples =
        prev.length > 0 &&
        prev.every(item => {
          const domain = extractDisplayDomain(item.url)
          return domain === 'canvas.studio' || domain === 'pulse.metrics.dev'
        })
      const base = isOnlySamples ? [] : [...prev]
      const seen = new Set(base.map(item => item.url))
      for (const url of normalized) {
        if (base.length >= 4) break
        if (!seen.has(url)) {
          seen.add(url)
          base.push({ url })
        }
      }
      return base
    })
    setIncludeWebProjects(true)
    setActiveTab('web')
    return true
  }

  function handleUpdateWebItem(index: number, patch: Partial<WebProjectInputItem>) {
    setWebItems(prev => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  function handleRemoveWebItem(index: number) {
    setWebItems(prev => prev.filter((_, i) => i !== index))
  }

  function handleApplyWebPreset(preset: 'dual' | 'wide') {
    setWebAddError(null)
    setWebItems(parseWebProjectItems(WEB_PRESETS[preset]))
    setWebLayout(preset === 'wide' ? 'wide' : 'card')
  }

  function handleJumpToSetup() {
    document.getElementById('install')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const modules: ModuleItem[] = [
    {
      id: 'header',
      label: t.moduleHeader,
      tag: '868×136',
      enabled: includeHeader,
      toggle: () =>
        setIncludeHeader(v => {
          if (!v) setActiveTab('header')
          return !v
        }),
    },
    {
      id: 'github',
      label: t.moduleGitHub,
      tag: 'GraphQL',
      enabled: includeGitHubStats,
      toggle: () =>
        setIncludeGitHubStats(v => {
          if (!v) setActiveTab('github')
          return !v
        }),
    },
    {
      id: 'oss',
      label: t.moduleOss,
      tag: 'PRs',
      enabled: includeOssContributions,
      toggle: () =>
        setIncludeOssContributions(v => {
          if (!v) setActiveTab('oss')
          return !v
        }),
    },
    {
      id: 'stack',
      label: t.moduleStack,
      tag: 'Glass',
      enabled: includeTechStack,
      toggle: () =>
        setIncludeTechStack(v => {
          if (!v) setActiveTab('stack')
          return !v
        }),
    },
    {
      id: 'web',
      label: t.moduleWeb,
      tag: 'OG Card',
      enabled: includeWebProjects,
      toggle: () =>
        setIncludeWebProjects(v => {
          if (!v) setActiveTab('web')
          return !v
        }),
    },
    {
      id: 'media',
      label: t.moduleMedia,
      tag: 'Photo/CSS',
      enabled: includeMedia,
      toggle: () =>
        setIncludeMedia(v => {
          if (!v) setActiveTab('media')
          return !v
        }),
    },
    {
      id: 'stores',
      label: t.moduleStores,
      tag: 'iOS/Play',
      enabled: includeStoreCards,
      toggle: () =>
        setIncludeStoreCards(v => {
          if (!v) setActiveTab('stores')
          return !v
        }),
    },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f7] text-[#1d1d1f]">
      <StudioHeader
        t={t}
        lang={lang}
        onToggleLang={() => setLang(prev => (prev === 'en' ? 'ko' : 'en'))}
        onJumpToSetup={handleJumpToSetup}
      />

      <main id="studio" className="flex-1">
        {/* Compact Studio Header */}
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-6 pb-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[26px] sm:text-[32px] font-semibold leading-[1.12] tracking-[-0.5px] text-[#1d1d1f]">
                {t.heroTitle}
              </h1>
              <p className="mt-1 text-[14.5px] text-[#6e6e73] max-w-[700px]">{t.heroLead}</p>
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
            <InspectorPanel
              t={t}
              lang={lang}
              activeTab={activeTab}
              modules={modules}
              onSelectTab={setActiveTab}
              githubUsername={githubUsername}
              hasInvalidUsername={hasInvalidUsername}
              quickLinks={quickLinks}
              targetBranch={targetBranch}
              hasInvalidBranch={hasInvalidBranch}
              onChangeGithubUsername={setGithubUsername}
              onChangeTargetBranch={setTargetBranch}
              profileName={profileName}
              profileRole={profileRole}
              profileBio={profileBio}
              profileStatus={profileStatus}
              profileAvatar={profileAvatar}
              onChangeProfileName={setProfileName}
              onChangeProfileRole={setProfileRole}
              onChangeProfileBio={setProfileBio}
              onChangeProfileStatus={setProfileStatus}
              onToggleProfileAvatar={() => setProfileAvatar(v => !v)}
              githubLookupStatus={githubLookupStatus}
              liveGithubStats={liveGithubStats}
              githubTitle={githubTitle}
              githubIncludePrivate={githubIncludePrivate}
              githubHide={githubHide}
              onChangeGithubTitle={setGithubTitle}
              onToggleGithubIncludePrivate={() => setGithubIncludePrivate(v => !v)}
              onToggleGithubHide={toggleGithubHide}
              ossLookupStatus={ossLookupStatus}
              liveOssSummary={liveOssSummary}
              ossCandidateRepos={ossCandidateRepos}
              ossTitle={ossTitle}
              ossInclude={ossInclude}
              ossExclude={ossExclude}
              ossSort={ossSort}
              onChangeOssTitle={setOssTitle}
              onChangeOssInclude={setOssInclude}
              onChangeOssExclude={setOssExclude}
              onChangeOssSort={setOssSort}
              onToggleOssRepo={handleToggleOssRepo}
              onResetOssSelection={handleResetOssSelection}
              techStackInput={techStackInput}
              stackTitle={stackTitle}
              stackSubtitle={stackSubtitle}
              onChangeTechStackInput={setTechStackInput}
              onChangeStackTitle={setStackTitle}
              onChangeStackSubtitle={setStackSubtitle}
              webItems={webItems}
              webPreviewMeta={webPreviewMeta}
              webLayout={webLayout}
              webAddError={webAddError}
              onAddWebUrls={handleAddWebUrls}
              onUpdateWebItem={handleUpdateWebItem}
              onRemoveWebItem={handleRemoveWebItem}
              onApplyWebPreset={handleApplyWebPreset}
              onChangeWebLayout={setWebLayout}
              mediaItemsInput={mediaItemsInput}
              mediaLayout={mediaLayout}
              mediaInterval={mediaInterval}
              mediaSlideCount={parsedMediaState.slides.length}
              mediaInvalid={parsedMediaState.invalid}
              localMediaEntries={localMediaEntries}
              mediaUploading={mediaUploading}
              mediaUploadError={mediaUploadError}
              canDownloadMediaSvg={canDownloadMediaSvg}
              onChangeMediaItemsInput={setMediaItemsInput}
              onChangeMediaLayout={setMediaLayout}
              onChangeMediaInterval={setMediaInterval}
              onUploadMediaFiles={handleUploadMediaFiles}
              onRemoveLocalMedia={handleRemoveLocalMedia}
              onDownloadMediaSvg={handleDownloadMediaSvg}
              urlInput={urlInput}
              lookupStatus={lookupStatus}
              liveLoadedCount={liveSummary ? liveSummary.apps.length : null}
              lookupError={lookupError}
              playDetectedParts={playDetectedParts}
              unrecognizedUrls={parsedInput.unrecognized}
              showDualStoreOptions={showDualStoreOptions}
              cardMode={cardMode}
              pairAppsInput={pairAppsInput}
              pairAppsError={parsedPairAppsState.error}
              showAppStoreSection={showAppStoreSection}
              displayedCountries={displayedCountries}
              effectiveCountries={effectiveCountries}
              customCountryInput={customCountryInput}
              showPlayStoreSection={showPlayStoreSection}
              effectivePlayCountry={effectivePlayCountry}
              effectivePlayLang={effectivePlayLang}
              showSeparateCards={showSeparateCards}
              showDownloads={showDownloads}
              customTitle={customTitle}
              excludeInput={excludeInput}
              hideOptions={hideOptions}
              onChangeUrlInput={setUrlInput}
              onChangeCardMode={setCardMode}
              onChangePairAppsInput={setPairAppsInput}
              onToggleCountry={toggleCountry}
              onChangeCustomCountryInput={setCustomCountryInput}
              onAddCustomCountry={handleAddCustomCountry}
              onChangePlayCountry={setManualPlayCountry}
              onChangePlayLang={setManualPlayLang}
              onToggleShowDownloads={() => setShowDownloads(v => !v)}
              onChangeCustomTitle={setCustomTitle}
              onChangeExcludeInput={setExcludeInput}
              onToggleHideOption={toggleHideOption}
            />

            <BentoPreviewCanvas
              t={t}
              lang={lang}
              selectedTheme={selectedTheme}
              backdrop={backdrop}
              headerPreviewSvg={headerPreviewSvg}
              bentoGridRows={bentoGridRows}
              wideStageCards={wideStageCards}
              hasAnyActiveModule={hasAnyActiveModule}
              isSingleNarrowCard={isSingleNarrowCard}
              includeStoreCards={includeStoreCards}
              includeAppLinks={includeAppLinks}
              previewAppLinks={previewAppLinks}
              hasAnyExplicitInput={hasAnyExplicitInput}
              hasValidPlayIds={hasValidPlayIds}
              hasCustomWebWithoutImage={hasCustomWebWithoutImage}
              activePresetId={activePresetId}
              simulateColdStart={simulateColdStart}
              onSelectTheme={handleSelectTheme}
              onChangeBackdrop={setBackdrop}
              onSelectSamplePreset={handleSelectSamplePreset}
              onToggleColdStart={() => setSimulateColdStart(v => !v)}
            />
          </div>
        </section>

        <SetupSection
          t={t}
          quickLinks={quickLinks}
          workflowYaml={workflowYaml}
          activeReadmeCode={activeReadmeCode}
          readmeTab={readmeTab}
          workflowThemes={workflowThemes}
          includeStoreCards={includeStoreCards}
          cardLinkTarget={cardLinkTarget}
          includeAppLinks={includeAppLinks}
          effectiveCountries={effectiveCountries}
          appStoreChipLinks={appStoreChipLinks}
          onSelectReadmeTab={setReadmeTab}
          onSelectCardLinkTarget={setCardLinkTarget}
          onToggleIncludeAppLinks={() => setIncludeAppLinks(v => !v)}
          onChangeAppCountryOverride={(trackId, country) =>
            setAppCountryOverrides(prev => ({ ...prev, [trackId]: country }))
          }
          onCopy={copyToClipboard}
        />
      </main>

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
