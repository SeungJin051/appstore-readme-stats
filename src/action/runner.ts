import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { renderCard } from '@/card/renderCard'
import { renderErrorCard } from '@/card/renderErrorCard'
import { renderGitHubStatsCard } from '@/card/renderGitHubStats'
import { renderMediaCard } from '@/card/renderMediaCard'
import { renderOssContributionsCard } from '@/card/renderOssContributions'
import { renderProfileHeaderCard } from '@/card/renderProfileHeader'
import { renderTechStackCard } from '@/card/renderTechStack'
import { renderWebProjectCard } from '@/card/renderWebProjectCard'
import {
  fetchOssContributions,
  inlineOssRepoAvatars,
  type OssContributionsSummary,
} from '@/services/github/contributions'
import { fetchGitHubStats, type GitHubStatsSummary } from '@/services/github/fetcher'
import { fetchIconAsDataUri, inlineTopAppIcons } from '@/services/iconFetcher'
import { fetchPortfolioSummary } from '@/services/itunes/aggregator'
import { inlineMediaSlideImages } from '@/services/media/loader'
import { fetchPlayPortfolioSummary } from '@/services/playstore/fetcher'
import {
  buildTechStackData,
  hasProfileHeaderInput,
  type ProfileHeaderData,
} from '@/services/profile/schema'
import { fetchWebProjects } from '@/services/web/fetcher'
import type { PortfolioSummary } from '@/services/types'
import { mergePortfoliosToUnified } from '@/services/unified/merger'
import type { ActionConfig } from './config'
import {
  buildRemoteUrl,
  publishSvgsToBranch,
  type GeneratedSvgAsset,
  type PublishBranchResult,
} from './publish'

export interface RunGenerationOptions {
  fetchImpl?: typeof fetch
  remoteUrlOverride?: string
  logger?: Pick<Console, 'info' | 'warn' | 'error'>
}

export interface RunGenerationResult {
  /** Primary summary (Unified when generated, otherwise App Store, otherwise Google Play) */
  summary?: PortfolioSummary
  appStoreSummary?: PortfolioSummary
  playStoreSummary?: PortfolioSummary
  unifiedSummary?: PortfolioSummary
  githubStats?: GitHubStatsSummary
  ossContributions?: OssContributionsSummary
  generatedCards: string[]
  writtenPaths: string[]
  assets: GeneratedSvgAsset[]
  publishResult?: PublishBranchResult
  usedFallback: boolean
}

interface StoreGenerationOutcome {
  summary?: PortfolioSummary
  assets: GeneratedSvgAsset[]
  usedFallback: boolean
  errorMessage?: string
}

interface GitHubGenerationOutcome {
  stats?: GitHubStatsSummary
  assets: GeneratedSvgAsset[]
  usedFallback: boolean
}

interface OssGenerationOutcome {
  summary?: OssContributionsSummary
  assets: GeneratedSvgAsset[]
  usedFallback: boolean
}

async function generateAppStoreAssets(
  config: ActionConfig,
  fetchImpl: typeof fetch,
  logger: Pick<Console, 'info' | 'warn' | 'error'>,
  emitAssets: boolean
): Promise<StoreGenerationOutcome> {
  let summary: PortfolioSummary | undefined
  let usedFallback = false

  try {
    const rawSummary = await fetchPortfolioSummary(
      {
        artistId: config.artistId,
        apps: config.apps,
        excludeApps: config.excludeApps,
        countries: config.countries,
      },
      { fetchImpl }
    )

    const enrichedSummary: PortfolioSummary = emitAssets
      ? {
          ...rawSummary,
          apps: await inlineTopAppIcons(rawSummary.apps, { fetchImpl }),
        }
      : rawSummary
    summary = enrichedSummary

    if (enrichedSummary.totalApps === 0) {
      if (!config.fallbackOnError) {
        throw new Error(
          `No App Store software apps found in storefronts (${config.countries.join(', ')}). Verify artist_id/apps and countries.`
        )
      }
      usedFallback = true
      logger.warn(
        `[appstore-readme-stats] No apps found in storefronts (${config.countries.join(', ')}); writing fallback status card.`
      )
    }

    const assets = emitAssets
      ? config.themes.map(theme => ({
          filename: `appstore-${theme}.svg`,
          content: renderCard(enrichedSummary, {
            theme,
            title: config.title,
            hide: config.hide,
            allowExternalIcons: false,
          }),
        }))
      : []

    return { summary, assets, usedFallback }
  } catch (error) {
    if (!config.fallbackOnError) {
      throw error
    }
    usedFallback = true
    const message = error instanceof Error ? error.message : 'Unable to fetch App Store metadata.'
    logger.warn(`[appstore-readme-stats] Falling back to status card: ${message}`)
    const assets = emitAssets
      ? config.themes.map(theme => ({
          filename: `appstore-${theme}.svg`,
          content: renderErrorCard({
            store: 'appstore',
            theme,
            title: 'App Store Stats Unavailable',
            message,
          }),
        }))
      : []
    return { summary, assets, usedFallback, errorMessage: message }
  }
}

async function generatePlayStoreAssets(
  config: ActionConfig,
  fetchImpl: typeof fetch,
  logger: Pick<Console, 'info' | 'warn' | 'error'>,
  emitAssets: boolean
): Promise<StoreGenerationOutcome> {
  let summary: PortfolioSummary | undefined
  let usedFallback = false

  try {
    const rawSummary = await fetchPlayPortfolioSummary(
      {
        playDeveloper: config.playDeveloper,
        playApps: config.playApps,
        playExcludeApps: config.playExcludeApps,
        playCountry: config.playCountry,
        playLang: config.playLang,
      },
      { fetchImpl }
    )

    const enrichedSummary: PortfolioSummary = emitAssets
      ? {
          ...rawSummary,
          apps: await inlineTopAppIcons(rawSummary.apps, { fetchImpl }),
        }
      : rawSummary
    summary = enrichedSummary

    if (enrichedSummary.totalApps === 0) {
      if (!config.fallbackOnError) {
        throw new Error(
          `No Google Play apps found for (${config.playCountry.toUpperCase()}). Verify play_developer, play_apps, and play_country.`
        )
      }
      usedFallback = true
      logger.warn(
        `[appstore-readme-stats] No Google Play apps found (${config.playCountry.toUpperCase()}); writing fallback status card.`
      )
    }

    const assets = emitAssets
      ? config.themes.map(theme => ({
          filename: `playstore-${theme}.svg`,
          content: renderCard(enrichedSummary, {
            theme,
            title: config.title,
            hide: config.hide,
            showDownloads: config.showDownloads,
            allowExternalIcons: false,
          }),
        }))
      : []

    return { summary, assets, usedFallback }
  } catch (error) {
    if (!config.fallbackOnError) {
      throw error
    }
    usedFallback = true
    const message = error instanceof Error ? error.message : 'Unable to fetch Google Play metadata.'
    logger.warn(`[appstore-readme-stats] Falling back to Google Play status card: ${message}`)
    const assets = emitAssets
      ? config.themes.map(theme => ({
          filename: `playstore-${theme}.svg`,
          content: renderErrorCard({
            store: 'playstore',
            theme,
            title: 'Google Play Stats Unavailable',
            message,
          }),
        }))
      : []
    return { summary, assets, usedFallback, errorMessage: message }
  }
}

async function generateUnifiedAssets(params: {
  config: ActionConfig
  appStoreOutcome?: StoreGenerationOutcome
  playStoreOutcome?: StoreGenerationOutcome
  fetchImpl: typeof fetch
  logger: Pick<Console, 'info' | 'warn' | 'error'>
}): Promise<StoreGenerationOutcome> {
  const { config, appStoreOutcome, playStoreOutcome, fetchImpl, logger } = params
  const appStoreSummary = appStoreOutcome?.summary
  const playStoreSummary = playStoreOutcome?.summary

  if (!appStoreSummary || !playStoreSummary) {
    const combinedErrors = [appStoreOutcome?.errorMessage, playStoreOutcome?.errorMessage]
      .filter((msg): msg is string => Boolean(msg))
      .join(' · ')
    const message =
      combinedErrors || 'Unable to fetch both App Store and Google Play metadata for unified card.'
    logger.warn(`[appstore-readme-stats] Falling back to Unified status card: ${message}`)
    const assets = config.themes.map(theme => ({
      filename: `mobile-${theme}.svg`,
      content: renderErrorCard({
        store: 'unified',
        theme,
        title: 'Mobile Store Stats Unavailable',
        message,
      }),
    }))
    return { assets, usedFallback: true, errorMessage: message }
  }

  const merged = mergePortfoliosToUnified(appStoreSummary, playStoreSummary, {
    pairs: config.pairApps,
  })
  const appsWithIcons = await inlineTopAppIcons(merged.apps, { fetchImpl })
  const unifiedSummary: PortfolioSummary = {
    ...merged,
    apps: appsWithIcons,
  }

  const usedFallback = unifiedSummary.totalApps === 0
  const assets = config.themes.map(theme => ({
    filename: `mobile-${theme}.svg`,
    content: renderCard(unifiedSummary, {
      theme,
      title: config.title,
      hide: config.hide,
      // Unified cards stay 100% symmetrical across App Store and Google Play
      showDownloads: false,
      allowExternalIcons: false,
    }),
  }))

  return { summary: unifiedSummary, assets, usedFallback }
}

async function generateGitHubStatsAssets(
  config: ActionConfig,
  fetchImpl: typeof fetch,
  logger: Pick<Console, 'info' | 'warn' | 'error'>
): Promise<GitHubGenerationOutcome> {
  const username = config.githubUsername
  if (!username) {
    return { assets: [], usedFallback: false }
  }

  try {
    const stats = await fetchGitHubStats(username, {
      token: config.token || undefined,
      includePrivate: config.githubIncludePrivate,
      fetchImpl,
    })

    const assets = config.themes.map(theme => ({
      filename: `github-${theme}.svg`,
      content: renderGitHubStatsCard(stats, {
        theme,
        title: config.githubTitle,
        hide: config.githubHide,
      }),
    }))

    return { stats, assets, usedFallback: false }
  } catch (error) {
    if (!config.fallbackOnError) {
      throw error
    }
    const message = error instanceof Error ? error.message : 'Unable to fetch GitHub stats.'
    logger.warn(`[appstore-readme-stats] Falling back to GitHub status card: ${message}`)
    const assets = config.themes.map(theme => ({
      filename: `github-${theme}.svg`,
      content: renderErrorCard({
        label: 'GitHub',
        theme,
        title: 'GitHub Stats Unavailable',
        message,
        hint: 'Verify github_username and GitHub API availability.',
      }),
    }))
    return { assets, usedFallback: true }
  }
}

async function generateOssContributionsAssets(
  config: ActionConfig,
  fetchImpl: typeof fetch,
  logger: Pick<Console, 'info' | 'warn' | 'error'>
): Promise<OssGenerationOutcome> {
  const username = config.githubUsername
  if (!username || !config.ossContributions) {
    return { assets: [], usedFallback: false }
  }

  try {
    const rawSummary = await fetchOssContributions(username, {
      token: config.token || undefined,
      include: config.ossInclude,
      exclude: config.ossExclude,
      sort: config.ossSort,
      fetchImpl,
    })
    const summary = await inlineOssRepoAvatars(rawSummary, { fetchImpl })

    const assets = config.themes.map(theme => ({
      filename: `oss-${theme}.svg`,
      content: renderOssContributionsCard(summary, {
        theme,
        title: config.ossTitle,
        allowExternalIcons: false,
      }),
    }))

    return { summary, assets, usedFallback: false }
  } catch (error) {
    if (!config.fallbackOnError) {
      throw error
    }
    const message =
      error instanceof Error ? error.message : 'Unable to fetch open-source contributions.'
    logger.warn(`[appstore-readme-stats] Falling back to OSS contributions status card: ${message}`)
    const assets = config.themes.map(theme => ({
      filename: `oss-${theme}.svg`,
      content: renderErrorCard({
        label: 'Contributions',
        theme,
        title: 'Open Source Unavailable',
        message,
        hint: 'Verify github_username and GitHub API availability.',
      }),
    }))
    return { assets, usedFallback: true }
  }
}

async function generateProfileHeaderAssets(
  config: ActionConfig,
  githubStats: GitHubStatsSummary | undefined,
  fetchImpl: typeof fetch
): Promise<GeneratedSvgAsset[]> {
  if (!hasProfileHeaderInput(config)) {
    return []
  }

  let avatarDataUri: string | undefined
  const avatarSourceUrl =
    githubStats?.avatarUrl ??
    (config.githubUsername
      ? `https://github.com/${encodeURIComponent(config.githubUsername)}.png?size=160`
      : undefined)

  if (config.profileAvatar && avatarSourceUrl) {
    avatarDataUri = await fetchIconAsDataUri(avatarSourceUrl, { fetchImpl })
  }

  const data: ProfileHeaderData = {
    name: config.profileName || githubStats?.name || config.githubUsername || 'Developer',
    role: config.profileRole,
    bio: config.profileBio,
    status: config.profileStatus,
    handle: config.githubUsername,
    avatarDataUri,
  }

  return config.themes.map(theme => ({
    filename: `header-${theme}.svg`,
    content: renderProfileHeaderCard(data, {
      theme,
      showAvatar: Boolean(config.profileAvatar && avatarDataUri),
      allowExternalIcons: false,
    }),
  }))
}

function generateTechStackAssets(config: ActionConfig): GeneratedSvgAsset[] {
  const stackData = buildTechStackData(config)
  if (!stackData) {
    return []
  }

  return config.themes.map(theme => ({
    filename: `stack-${theme}.svg`,
    content: renderTechStackCard(stackData, { theme }),
  }))
}

async function generateMediaAssets(
  config: ActionConfig,
  fetchImpl: typeof fetch
): Promise<GeneratedSvgAsset[]> {
  if (config.mediaSlides.length === 0) {
    return []
  }

  const slidesWithImages = await inlineMediaSlideImages(config.mediaSlides, { fetchImpl })
  return config.themes.map(theme => ({
    filename: `media-${theme}.svg`,
    content: renderMediaCard(
      {
        title: config.mediaTitle,
        layout: config.mediaLayout,
        intervalSec: config.mediaInterval,
        slides: slidesWithImages,
      },
      { theme, allowExternalIcons: false }
    ),
  }))
}

async function generateWebProjectAssets(
  config: ActionConfig,
  fetchImpl: typeof fetch
): Promise<GeneratedSvgAsset[]> {
  if (config.webProjects.length === 0) {
    return []
  }

  const resolvedProjects = await fetchWebProjects(config.webProjects, {
    fetchImpl,
    layout: config.webLayout,
  })

  const assets: GeneratedSvgAsset[] = []
  resolvedProjects.forEach((project, idx) => {
    const slot = idx + 1
    for (const theme of config.themes) {
      assets.push({
        filename: `web-${slot}-${theme}.svg`,
        content: renderWebProjectCard(project, {
          theme,
          allowExternalIcons: false,
        }),
      })
    }
  })
  return assets
}

export async function runCardGeneration(
  config: ActionConfig,
  options: RunGenerationOptions = {}
): Promise<RunGenerationResult> {
  const logger = options.logger ?? console
  const fetchImpl = options.fetchImpl ?? fetch

  const hasAppStore = Boolean(config.artistId) || config.apps.length > 0
  const hasPlayStore = Boolean(config.playDeveloper) || config.playApps.length > 0
  const hasBothStores = hasAppStore && hasPlayStore
  const hasGitHub = Boolean(config.githubUsername)
  const hasHeader = hasProfileHeaderInput(config)
  const hasTechStack = Boolean(buildTechStackData(config))
  const hasMedia = config.mediaSlides.length > 0
  const hasWeb = config.webProjects.length > 0

  const wantsUnified = config.cardMode === 'unified' || config.cardMode === 'both'
  const canBuildUnified = wantsUnified && hasBothStores
  if (wantsUnified && !hasBothStores && (hasAppStore || hasPlayStore)) {
    logger.warn(
      `[appstore-readme-stats] card_mode="${config.cardMode}" requires both App Store and Google Play inputs; generating single-store card instead.`
    )
  }
  const emitSeparateAssets =
    config.cardMode === 'separate' || config.cardMode === 'both' || !hasBothStores

  const assets: GeneratedSvgAsset[] = []
  const generatedCards: string[] = []
  let appStoreOutcome: StoreGenerationOutcome | undefined
  let playStoreOutcome: StoreGenerationOutcome | undefined
  let unifiedSummary: PortfolioSummary | undefined
  let githubStats: GitHubStatsSummary | undefined
  let ossContributions: OssContributionsSummary | undefined
  let usedFallback = false

  if (hasGitHub) {
    const githubOutcome = await generateGitHubStatsAssets(config, fetchImpl, logger)
    githubStats = githubOutcome.stats
    assets.push(...githubOutcome.assets)
    usedFallback = usedFallback || githubOutcome.usedFallback
    if (githubOutcome.assets.length > 0) {
      generatedCards.push('github')
    }

    if (config.ossContributions) {
      const ossOutcome = await generateOssContributionsAssets(config, fetchImpl, logger)
      ossContributions = ossOutcome.summary
      assets.push(...ossOutcome.assets)
      usedFallback = usedFallback || ossOutcome.usedFallback
      if (ossOutcome.assets.length > 0) {
        generatedCards.push('oss')
      }
    }
  }

  if (hasHeader) {
    const headerAssets = await generateProfileHeaderAssets(config, githubStats, fetchImpl)
    assets.push(...headerAssets)
    if (headerAssets.length > 0) {
      generatedCards.push('header')
    }
  }

  if (hasTechStack) {
    const stackAssets = generateTechStackAssets(config)
    assets.push(...stackAssets)
    if (stackAssets.length > 0) {
      generatedCards.push('stack')
    }
  }

  if (hasMedia) {
    const mediaAssets = await generateMediaAssets(config, fetchImpl)
    assets.push(...mediaAssets)
    if (mediaAssets.length > 0) {
      generatedCards.push('media')
    }
  }

  if (hasWeb) {
    const webAssets = await generateWebProjectAssets(config, fetchImpl)
    assets.push(...webAssets)
    if (webAssets.length > 0) {
      generatedCards.push('web')
    }
  }

  if (hasAppStore) {
    appStoreOutcome = await generateAppStoreAssets(config, fetchImpl, logger, emitSeparateAssets)
    assets.push(...appStoreOutcome.assets)
    usedFallback = usedFallback || appStoreOutcome.usedFallback
    if (appStoreOutcome.assets.length > 0) {
      generatedCards.push('appstore')
    }
  }

  if (hasPlayStore) {
    playStoreOutcome = await generatePlayStoreAssets(config, fetchImpl, logger, emitSeparateAssets)
    assets.push(...playStoreOutcome.assets)
    usedFallback = usedFallback || playStoreOutcome.usedFallback
    if (playStoreOutcome.assets.length > 0) {
      generatedCards.push('playstore')
    }
  }

  if (canBuildUnified) {
    const unifiedOutcome = await generateUnifiedAssets({
      config,
      appStoreOutcome,
      playStoreOutcome,
      fetchImpl,
      logger,
    })
    unifiedSummary = unifiedOutcome.summary
    assets.push(...unifiedOutcome.assets)
    usedFallback = usedFallback || unifiedOutcome.usedFallback
    if (unifiedOutcome.assets.length > 0) {
      generatedCards.push('mobile')
    }
  }

  const appStoreSummary = appStoreOutcome?.summary
  const playStoreSummary = playStoreOutcome?.summary
  const summary = unifiedSummary ?? appStoreSummary ?? playStoreSummary

  mkdirSync(config.outputDir, { recursive: true })
  const writtenPaths: string[] = []
  for (const asset of assets) {
    const fullPath = path.join(config.outputDir, asset.filename)
    writeFileSync(fullPath, asset.content, 'utf8')
    writtenPaths.push(fullPath)
  }

  const noteParts: string[] = []
  if (generatedCards.length > 0) {
    noteParts.push(`cards: ${generatedCards.join(', ')}`)
  }
  if (unifiedSummary && config.cardMode === 'unified') {
    noteParts.push(
      `${unifiedSummary.totalApps} unified app(s) merged from ${appStoreSummary?.totalApps ?? 0} App Store + ${playStoreSummary?.totalApps ?? 0} Google Play`
    )
  } else if (unifiedSummary) {
    noteParts.push(
      `${(appStoreSummary?.totalApps ?? 0) + (playStoreSummary?.totalApps ?? 0)} store app(s), ${unifiedSummary.totalApps} unified`
    )
  } else if (hasAppStore || hasPlayStore) {
    noteParts.push(`${(appStoreSummary?.totalApps ?? 0) + (playStoreSummary?.totalApps ?? 0)} apps`)
  }
  const summaryNote = noteParts.join(' · ') || 'kit'
  logger.info(
    `[appstore-readme-stats] Generated ${writtenPaths.length} SVG(s) in ${config.outputDir} (${summaryNote}).`
  )

  let publishResult: PublishBranchResult | undefined
  if (config.targetBranch) {
    if (config.targetBranch === 'main' || config.targetBranch === 'master') {
      logger.warn(
        `[appstore-readme-stats] target_branch is set to "${config.targetBranch}". Using a dedicated branch like "appstore-stats" is strongly recommended.`
      )
    }

    const usesDefaultRemote = !options.remoteUrlOverride
    const remoteUrl =
      options.remoteUrlOverride ??
      (config.repository && config.token ? buildRemoteUrl(config.serverUrl, config.repository) : '')

    if (!remoteUrl) {
      throw new Error(
        'target_branch is set, but GITHUB_REPOSITORY or token is missing. Pass token (with permissions: contents: write) or set target_branch to empty string.'
      )
    }

    publishResult = publishSvgsToBranch({
      files: assets,
      targetBranch: config.targetBranch,
      commitMessage: config.commitMessage,
      remoteUrl,
      authServerUrl: usesDefaultRemote ? config.serverUrl : undefined,
      authToken: usesDefaultRemote ? config.token : undefined,
      secretToMask: config.token || undefined,
    })

    if (publishResult.changed) {
      logger.info(
        `[appstore-readme-stats] Published ${publishResult.publishedFiles.join(', ')} to branch "${publishResult.branch}".`
      )
    } else {
      logger.info(
        `[appstore-readme-stats] No changes detected on branch "${publishResult.branch}"; skipped commit.`
      )
    }
  }

  return {
    summary,
    appStoreSummary,
    playStoreSummary,
    unifiedSummary,
    githubStats,
    ossContributions,
    generatedCards,
    writtenPaths,
    assets,
    publishResult,
    usedFallback,
  }
}
