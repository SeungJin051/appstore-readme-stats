import { parseActionConfig, writeGitHubOutputs } from './config'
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
    const message = error instanceof Error ? error.message : String(error)
    console.error(`::error::${message}`)
    process.exitCode = 1
  }
}

void main()
