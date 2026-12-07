import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

export interface GeneratedSvgAsset {
  filename: string
  content: string
}

export interface PublishBranchOptions {
  files: GeneratedSvgAsset[]
  targetBranch: string
  commitMessage: string
  remoteUrl: string
  authServerUrl?: string
  authToken?: string
  secretToMask?: string
}

export interface PublishBranchResult {
  branch: string
  changed: boolean
  publishedFiles: string[]
}

const GIT_TIMEOUT_MS = 60_000
const MAX_PUSH_RETRIES = 2

/**
 * 5-layer longest-first secret sanitizer covering raw, WHATWG URL.password, encodeURIComponent,
 * Base64 Basic Auth (`x-access-token:<secret>`), and generic URL credential fallbacks.
 */
export function sanitizeSecret(text: string, secret?: string): string {
  let masked = text
  if (secret) {
    const urlEncoded = (() => {
      try {
        const u = new URL('https://x.invalid')
        u.password = secret
        return u.password
      } catch {
        return ''
      }
    })()

    const variants = Array.from(
      new Set([
        secret,
        urlEncoded,
        encodeURIComponent(secret),
        Buffer.from(`x-access-token:${secret}`).toString('base64'),
      ])
    )
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)

    for (const candidate of variants) {
      masked = masked.split(candidate).join('***')
    }
  }
  return masked.replace(/(https?:\/\/[^:/@\s]+:)([^@\s]+)(@)/gi, '$1***$3')
}

export function normalizeServerUrl(serverUrl: string): string {
  const parsed = new URL(serverUrl.trim())
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`Invalid GitHub server URL protocol: "${parsed.protocol}"`)
  }
  return parsed.toString().replace(/\/+$/, '')
}

/**
 * Builds a clean, credential-free remote git URL.
 */
export function buildRemoteUrl(serverUrl: string, repository: string): string {
  const baseUrl = normalizeServerUrl(serverUrl)
  const cleanRepo = repository.trim().replace(/^\/+|\/+$/g, '')
  if (!/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(cleanRepo)) {
    throw new Error(`Invalid GITHUB_REPOSITORY format: "${repository}"`)
  }
  return `${baseUrl}/${cleanRepo}.git`
}

/**
 * Appends Git >= 2.31 GIT_CONFIG_* entries for HTTP Basic Auth without writing secrets to .git/config or argv,
 * preserving any existing GIT_CONFIG_* entries configured by the runner environment.
 */
export function buildGitAuthEnv(
  serverUrl: string | undefined,
  token: string | undefined,
  baseEnv: NodeJS.ProcessEnv = process.env
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...baseEnv,
    GIT_TERMINAL_PROMPT: '0',
  }

  if (!serverUrl || !token) {
    return env
  }

  const baseUrl = normalizeServerUrl(serverUrl)
  const startIdx = Math.max(0, Number.parseInt(baseEnv.GIT_CONFIG_COUNT ?? '0', 10) || 0)
  const basicAuth = Buffer.from(`x-access-token:${token}`).toString('base64')

  env.GIT_CONFIG_COUNT = String(startIdx + 1)
  env[`GIT_CONFIG_KEY_${startIdx}`] = `http.${baseUrl}/.extraHeader`
  env[`GIT_CONFIG_VALUE_${startIdx}`] = `AUTHORIZATION: basic ${basicAuth}`
  return env
}

function runGit(
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
  secretToMask?: string
): string {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: GIT_TIMEOUT_MS,
      env,
    }).trim()
  } catch (error) {
    const err = error as { stderr?: string | Buffer; message?: string }
    const rawDetail =
      (typeof err.stderr === 'string'
        ? err.stderr
        : err.stderr instanceof Buffer
          ? err.stderr.toString('utf8')
          : err.message) ?? 'Unknown git error'
    // Intentionally omit raw `cause` so unmasked credentials in git stderr cannot leak via stack inspection
    // eslint-disable-next-line preserve-caught-error
    throw new Error(
      `git ${args[0] ?? ''} failed: ${sanitizeSecret(rawDetail.trim(), secretToMask)}`
    )
  }
}

function hasStagedChanges(cwd: string, env: NodeJS.ProcessEnv): boolean {
  try {
    execFileSync('git', ['diff', '--cached', '--quiet'], {
      cwd,
      stdio: ['ignore', 'ignore', 'ignore'],
      timeout: GIT_TIMEOUT_MS,
      env,
    })
    return false
  } catch {
    return true
  }
}

function isNonFastForwardError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  return /non-fast-forward|fetch first|failed to push some refs/i.test(error.message)
}

/**
 * Safely publishes generated SVG files to a dedicated branch without touching main branch history
 * or deleting unrelated files already present on targetBranch.
 */
export function publishSvgsToBranch(options: PublishBranchOptions): PublishBranchResult {
  const { files, targetBranch, commitMessage, remoteUrl, authServerUrl, authToken } = options
  const secretToMask = options.secretToMask ?? authToken

  if (files.length === 0) {
    return { branch: targetBranch, changed: false, publishedFiles: [] }
  }

  const gitEnv = buildGitAuthEnv(authServerUrl, authToken)

  for (let attempt = 0; attempt <= MAX_PUSH_RETRIES; attempt++) {
    const workDir = mkdtempSync(path.join(tmpdir(), 'appstore-readme-stats-'))
    try {
      runGit(['init', '-q'], workDir, gitEnv, secretToMask)
      runGit(['config', 'user.name', 'github-actions[bot]'], workDir, gitEnv, secretToMask)
      runGit(
        ['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'],
        workDir,
        gitEnv,
        secretToMask
      )
      runGit(['remote', 'add', '--', 'origin', remoteUrl], workDir, gitEnv, secretToMask)

      // Check explicitly for refs/heads/<branch> so identically named tags cannot shadow the branch
      const remoteHead = runGit(
        ['ls-remote', '--heads', 'origin', `refs/heads/${targetBranch}`],
        workDir,
        gitEnv,
        secretToMask
      )

      if (remoteHead.length > 0) {
        runGit(
          ['fetch', '--depth=1', 'origin', `refs/heads/${targetBranch}`],
          workDir,
          gitEnv,
          secretToMask
        )
        runGit(['checkout', '-B', targetBranch, 'FETCH_HEAD'], workDir, gitEnv, secretToMask)
      } else {
        runGit(['checkout', '--orphan', targetBranch], workDir, gitEnv, secretToMask)
      }

      const writtenNames: string[] = []
      for (const file of files) {
        const safeName = path.basename(file.filename)
        writeFileSync(path.join(workDir, safeName), file.content, 'utf8')
        writtenNames.push(safeName)
      }

      // Force-add explicitly named SVG files so an existing .gitignore (*.svg) on targetBranch cannot block updates
      runGit(['add', '-f', '--', ...writtenNames], workDir, gitEnv, secretToMask)

      if (!hasStagedChanges(workDir, gitEnv)) {
        return {
          branch: targetBranch,
          changed: false,
          publishedFiles: writtenNames,
        }
      }

      runGit(['commit', '-m', commitMessage], workDir, gitEnv, secretToMask)
      runGit(['push', 'origin', `HEAD:refs/heads/${targetBranch}`], workDir, gitEnv, secretToMask)

      return {
        branch: targetBranch,
        changed: true,
        publishedFiles: writtenNames,
      }
    } catch (error) {
      if (attempt < MAX_PUSH_RETRIES && isNonFastForwardError(error)) {
        continue
      }
      throw error
    } finally {
      rmSync(workDir, { recursive: true, force: true })
    }
  }

  throw new Error(`Failed to publish SVGs to branch "${targetBranch}" after retries`)
}
