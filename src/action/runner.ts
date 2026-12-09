import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { renderCard } from '@/card/renderCard'
import { renderErrorCard } from '@/card/renderErrorCard'
import { inlineTopAppIcons } from '@/services/iconFetcher'
import { fetchPortfolioSummary } from '@/services/itunes/aggregator'
import { fetchPlayPortfolioSummary } from '@/services/playstore/fetcher'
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

export async function runCardGeneration(
  config: ActionConfig,
  options: RunGenerationOptions = {}
): Promise<RunGenerationResult> {
  const logger = options.logger ?? console
  const fetchImpl = options.fetchImpl ?? fetch

  const hasAppStore = Boolean(config.artistId) || config.apps.length > 0
  const hasPlayStore = Boolean(config.playDeveloper) || config.playApps.length > 0
  const hasBothStores = hasAppStore && hasPlayStore

  const wantsUnified = config.cardMode === 'unified' || config.cardMode === 'both'
  const canBuildUnified = wantsUnified && hasBothStores
  if (wantsUnified && !hasBothStores) {
    logger.warn(
      `[appstore-readme-stats] card_mode="${config.cardMode}" requires both App Store and Google Play inputs; generating single-store card instead.`
    )
  }
  const emitSeparateAssets =
    config.cardMode === 'separate' || config.cardMode === 'both' || !hasBothStores

  const assets: GeneratedSvgAsset[] = []
  let appStoreOutcome: StoreGenerationOutcome | undefined
  let playStoreOutcome: StoreGenerationOutcome | undefined
  let unifiedSummary: PortfolioSummary | undefined
  let usedFallback = false

  if (hasAppStore) {
    appStoreOutcome = await generateAppStoreAssets(config, fetchImpl, logger, emitSeparateAssets)
    assets.push(...appStoreOutcome.assets)
    usedFallback = usedFallback || appStoreOutcome.usedFallback
  }

  if (hasPlayStore) {
    playStoreOutcome = await generatePlayStoreAssets(config, fetchImpl, logger, emitSeparateAssets)
    assets.push(...playStoreOutcome.assets)
    usedFallback = usedFallback || playStoreOutcome.usedFallback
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

  const summaryNote =
    unifiedSummary && config.cardMode === 'unified'
      ? `${unifiedSummary.totalApps} unified app(s) merged from ${appStoreSummary?.totalApps ?? 0} App Store + ${playStoreSummary?.totalApps ?? 0} Google Play`
      : unifiedSummary
        ? `${(appStoreSummary?.totalApps ?? 0) + (playStoreSummary?.totalApps ?? 0)} store app(s), ${unifiedSummary.totalApps} unified`
        : `${(appStoreSummary?.totalApps ?? 0) + (playStoreSummary?.totalApps ?? 0)} apps`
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
    writtenPaths,
    assets,
    publishResult,
    usedFallback,
  }
}
