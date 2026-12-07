import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { renderCard } from '@/card/renderCard'
import { renderErrorCard } from '@/card/renderErrorCard'
import { fetchPortfolioSummary, type PortfolioSummary } from '@/services/itunes/aggregator'
import { inlineTopAppIcons } from '@/services/itunes/iconFetcher'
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
  summary?: PortfolioSummary
  writtenPaths: string[]
  assets: GeneratedSvgAsset[]
  publishResult?: PublishBranchResult
  usedFallback: boolean
}

export async function runCardGeneration(
  config: ActionConfig,
  options: RunGenerationOptions = {}
): Promise<RunGenerationResult> {
  const logger = options.logger ?? console
  const fetchImpl = options.fetchImpl ?? fetch

  let summary: PortfolioSummary | undefined
  let assets: GeneratedSvgAsset[]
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

    assets = config.themes.map(theme => ({
      filename: `appstore-${theme}.svg`,
      content: renderCard(enrichedSummary, {
        theme,
        title: config.title,
        hide: config.hide,
        allowExternalIcons: false,
      }),
    }))
  } catch (error) {
    if (!config.fallbackOnError) {
      throw error
    }
    usedFallback = true
    const message = error instanceof Error ? error.message : 'Unable to fetch App Store metadata.'
    logger.warn(`[appstore-readme-stats] Falling back to status card: ${message}`)
    assets = config.themes.map(theme => ({
      filename: `appstore-${theme}.svg`,
      content: renderErrorCard({
        theme,
        title: 'App Store Stats Unavailable',
        message,
      }),
    }))
  }

  mkdirSync(config.outputDir, { recursive: true })
  const writtenPaths: string[] = []
  for (const asset of assets) {
    const fullPath = path.join(config.outputDir, asset.filename)
    writeFileSync(fullPath, asset.content, 'utf8')
    writtenPaths.push(fullPath)
  }

  logger.info(
    `[appstore-readme-stats] Generated ${writtenPaths.length} SVG(s) in ${config.outputDir} (${summary?.totalApps ?? 0} apps).`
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
    writtenPaths,
    assets,
    publishResult,
    usedFallback,
  }
}
