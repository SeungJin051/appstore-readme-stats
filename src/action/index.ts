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
    writeGitHubOutputs({
      files: result.writtenPaths.join('\n'),
      app_count: String(result.summary?.totalApps ?? 0),
    })
  } catch (error) {
    console.error(`::error::${escapeGitHubCommandData(formatActionError(error))}`)
    process.exitCode = 1
  }
}

void main()
