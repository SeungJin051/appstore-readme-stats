import { parseCliArgs } from './config'
import { runCardGeneration } from './runner'

async function main(): Promise<void> {
  try {
    const config = parseCliArgs(process.argv.slice(2))
    const result = await runCardGeneration(config)
    for (const file of result.writtenPaths) {
      console.log(`Written: ${file}`)
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`Error: ${message}`)
    process.exitCode = 1
  }
}

void main()
