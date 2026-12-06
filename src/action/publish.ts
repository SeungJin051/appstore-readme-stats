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
  secretToMask?: string
}

export interface PublishBranchResult {
  branch: string
  changed: boolean
  publishedFiles: string[]
}

export function sanitizeSecret(text: string, secret?: string): string {
  if (!secret) return text
  return text.split(secret).join('***')
}

export function buildAuthenticatedRemoteUrl(
  serverUrl: string,
  repository: string,
  token: string
): string {
  const url = new URL(`${serverUrl}/${repository}.git`)
  url.username = 'x-access-token'
  url.password = token
  return url.toString()
}

function runGit(args: string[], cwd: string, secretToMask?: string): string {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: '0',
      },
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

/**
 * Safely publishes generated SVG files to a dedicated branch without touching main branch history
 * or deleting unrelated files already present on targetBranch.
 */
export function publishSvgsToBranch(options: PublishBranchOptions): PublishBranchResult {
  const { files, targetBranch, commitMessage, remoteUrl, secretToMask } = options

  if (files.length === 0) {
    return { branch: targetBranch, changed: false, publishedFiles: [] }
  }

  const workDir = mkdtempSync(path.join(tmpdir(), 'appstore-readme-stats-'))
  try {
    runGit(['init', '-q'], workDir, secretToMask)
    runGit(['config', 'user.name', 'github-actions[bot]'], workDir, secretToMask)
    runGit(
      ['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'],
      workDir,
      secretToMask
    )
    runGit(['remote', 'add', 'origin', remoteUrl], workDir, secretToMask)

    // Check if targetBranch already exists on remote so we preserve any existing files on that branch
    const remoteHead = runGit(
      ['ls-remote', '--heads', 'origin', `refs/heads/${targetBranch}`],
      workDir,
      secretToMask
    )

    if (remoteHead.length > 0) {
      runGit(['fetch', '--depth=1', 'origin', targetBranch], workDir, secretToMask)
      runGit(['checkout', '-B', targetBranch, 'FETCH_HEAD'], workDir, secretToMask)
    } else {
      runGit(['checkout', '--orphan', targetBranch], workDir, secretToMask)
    }

    const writtenNames: string[] = []
    for (const file of files) {
      const safeName = path.basename(file.filename)
      writeFileSync(path.join(workDir, safeName), file.content, 'utf8')
      writtenNames.push(safeName)
    }

    runGit(['add', '--', ...writtenNames], workDir, secretToMask)

    const status = runGit(['status', '--porcelain'], workDir, secretToMask)
    if (status.length === 0) {
      return {
        branch: targetBranch,
        changed: false,
        publishedFiles: writtenNames,
      }
    }

    runGit(['commit', '-m', commitMessage], workDir, secretToMask)
    runGit(['push', 'origin', `HEAD:refs/heads/${targetBranch}`], workDir, secretToMask)

    return {
      branch: targetBranch,
      changed: true,
      publishedFiles: writtenNames,
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true })
  }
}
