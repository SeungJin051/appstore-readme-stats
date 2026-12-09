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
    writeGitHubOutputs({
      files: result.writtenPaths.join('\n'),
      app_count: String(appStoreCount + playStoreCount),
      play_app_count: String(playStoreCount),
    })
  } catch (error) {
    console.error(`::error::${escapeGitHubCommandData(formatActionError(error))}`)
    process.exitCode = 1
  }
}

void main()
