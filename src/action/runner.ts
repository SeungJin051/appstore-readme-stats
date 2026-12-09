import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { renderCard } from '@/card/renderCard'
import { renderErrorCard } from '@/card/renderErrorCard'
import { inlineTopAppIcons } from '@/services/iconFetcher'
import { fetchPortfolioSummary } from '@/services/itunes/aggregator'
import { fetchPlayPortfolioSummary } from '@/services/playstore/fetcher'
import type { PortfolioSummary } from '@/services/types'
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
  /** Primary summary (App Store summary when present, otherwise Google Play summary) */
  summary?: PortfolioSummary
  appStoreSummary?: PortfolioSummary
  playStoreSummary?: PortfolioSummary
  writtenPaths: string[]
  assets: GeneratedSvgAsset[]
  publishResult?: PublishBranchResult
  usedFallback: boolean
}

async function generateAppStoreAssets(
  config: ActionConfig,
  fetchImpl: typeof fetch,
  logger: Pick<Console, 'info' | 'warn' | 'error'>
): Promise<{
  summary?: PortfolioSummary
  assets: GeneratedSvgAsset[]
  usedFallback: boolean
}> {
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

    const appsWithIcons = await inlineTopAppIcons(rawSummary.apps, { fetchImpl })
    const enrichedSummary: PortfolioSummary = {
      ...rawSummary,
      apps: appsWithIcons,
    }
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

    const assets = config.themes.map(theme => ({
      filename: `appstore-${theme}.svg`,
      content: renderCard(enrichedSummary, {
        theme,
        title: config.title,
        hide: config.hide,
        allowExternalIcons: false,
      }),
    }))

    return { summary, assets, usedFallback }
  } catch (error) {
    if (!config.fallbackOnError) {
      throw error
    }
    usedFallback = true
    const message = error instanceof Error ? error.message : 'Unable to fetch App Store metadata.'
    logger.warn(`[appstore-readme-stats] Falling back to status card: ${message}`)
    const assets = config.themes.map(theme => ({
      filename: `appstore-${theme}.svg`,
      content: renderErrorCard({
        store: 'appstore',
        theme,
        title: 'App Store Stats Unavailable',
        message,
      }),
    }))
    return { summary, assets, usedFallback }
  }
}

async function generatePlayStoreAssets(
  config: ActionConfig,
  fetchImpl: typeof fetch,
  logger: Pick<Console, 'info' | 'warn' | 'error'>
): Promise<{
  summary?: PortfolioSummary
  assets: GeneratedSvgAsset[]
  usedFallback: boolean
}> {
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

    const appsWithIcons = await inlineTopAppIcons(rawSummary.apps, { fetchImpl })
    const enrichedSummary: PortfolioSummary = {
      ...rawSummary,
      apps: appsWithIcons,
    }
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

    const assets = config.themes.map(theme => ({
      filename: `playstore-${theme}.svg`,
      content: renderCard(enrichedSummary, {
        theme,
        title: config.title,
        hide: config.hide,
        showDownloads: config.showDownloads,
        allowExternalIcons: false,
      }),
    }))

    return { summary, assets, usedFallback }
  } catch (error) {
    if (!config.fallbackOnError) {
      throw error
    }
    usedFallback = true
    const message = error instanceof Error ? error.message : 'Unable to fetch Google Play metadata.'
    logger.warn(`[appstore-readme-stats] Falling back to Google Play status card: ${message}`)
    const assets = config.themes.map(theme => ({
      filename: `playstore-${theme}.svg`,
      content: renderErrorCard({
        store: 'playstore',
        theme,
        title: 'Google Play Stats Unavailable',
        message,
      }),
    }))
    return { summary, assets, usedFallback }
  }
}

export async function runCardGeneration(
  config: ActionConfig,
  options: RunGenerationOptions = {}
): Promise<RunGenerationResult> {
  const logger = options.logger ?? console
  const fetchImpl = options.fetchImpl ?? fetch

  const hasAppStore = Boolean(config.artistId) || config.apps.length > 0
  const hasPlayStore = Boolean(config.playDeveloper) || config.playApps.length > 0

  const assets: GeneratedSvgAsset[] = []
  let appStoreSummary: PortfolioSummary | undefined
  let playStoreSummary: PortfolioSummary | undefined
  let usedFallback = false

  if (hasAppStore) {
    const appStoreResult = await generateAppStoreAssets(config, fetchImpl, logger)
    appStoreSummary = appStoreResult.summary
    assets.push(...appStoreResult.assets)
    usedFallback = usedFallback || appStoreResult.usedFallback
  }

  if (hasPlayStore) {
    const playStoreResult = await generatePlayStoreAssets(config, fetchImpl, logger)
    playStoreSummary = playStoreResult.summary
    assets.push(...playStoreResult.assets)
    usedFallback = usedFallback || playStoreResult.usedFallback
  }

  const summary = appStoreSummary ?? playStoreSummary

  mkdirSync(config.outputDir, { recursive: true })
  const writtenPaths: string[] = []
  for (const asset of assets) {
    const fullPath = path.join(config.outputDir, asset.filename)
    writeFileSync(fullPath, asset.content, 'utf8')
    writtenPaths.push(fullPath)
  }

  const totalAppCount = (appStoreSummary?.totalApps ?? 0) + (playStoreSummary?.totalApps ?? 0)
  logger.info(
    `[appstore-readme-stats] Generated ${writtenPaths.length} SVG(s) in ${config.outputDir} (${totalAppCount} apps).`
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
    writtenPaths,
    assets,
    publishResult,
    usedFallback,
  }
}
