import {
  escapeGitHubCommandData,
  formatActionError,
  parseActionConfig,
  writeGitHubOutputs,
} from './config'
import { runCardGeneration } from './runner'

async function main(): Promise<void> {
  try {
    const config = parseActionConfig(process.env)
    const result = await runCardGeneration(config)
    const appStoreCount = result.appStoreSummary?.totalApps ?? 0
    const playStoreCount = result.playStoreSummary?.totalApps ?? 0
    const unifiedCount = result.unifiedSummary?.totalApps ?? 0
    const totalCount =
      config.cardMode === 'unified' && result.unifiedSummary
        ? unifiedCount
        : appStoreCount + playStoreCount
    writeGitHubOutputs({
      files: result.writtenPaths.join('\n'),
      generated_cards: result.generatedCards.join(','),
      app_count: String(totalCount),
      play_app_count: String(playStoreCount),
      unified_app_count: String(unifiedCount),
    })
  } catch (error) {
    console.error(`::error::${escapeGitHubCommandData(formatActionError(error))}`)
    process.exitCode = 1
  }
}

void main()
