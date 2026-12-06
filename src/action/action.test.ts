import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { XMLValidator } from 'fast-xml-parser'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseActionConfig, parseCliArgs, validateBranchName, writeGitHubOutputs } from './config'
import { publishSvgsToBranch, sanitizeSecret } from './publish'
import { runCardGeneration } from './runner'

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01])

const tempDirs: string[] = []
function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  }
})

describe('action config & outputs', () => {
  it('parses INPUT_* environment variables into ActionConfig', () => {
    const cfg = parseActionConfig({
      INPUT_APPS: '123456, 789012',
      INPUT_COUNTRIES: 'kr,us',
      INPUT_THEMES: 'apple-light,github-dark',
      INPUT_TITLE: 'Genie Apps',
      INPUT_HIDE: 'reviews',
      INPUT_OUTPUT_DIR: 'dist/cards',
      INPUT_TARGET_BRANCH: 'appstore-stats',
      INPUT_TOKEN: 'ghs_secret_123',
      GITHUB_REPOSITORY: 'SeungJin051/SeungJin051',
    })

    expect(cfg.apps).toEqual(['123456', '789012'])
    expect(cfg.countries).toEqual(['kr', 'us'])
    expect(cfg.themes).toEqual(['apple-light', 'github-dark'])
    expect(cfg.title).toBe('Genie Apps')
    expect(cfg.hide).toEqual(['reviews'])
    expect(cfg.outputDir).toBe('dist/cards')
    expect(cfg.targetBranch).toBe('appstore-stats')
    expect(cfg.token).toBe('ghs_secret_123')
  })

  it('rejects unsafe branch names', () => {
    expect(() => validateBranchName('--force')).toThrow(/Invalid target_branch/i)
    expect(() => validateBranchName('a..b')).toThrow(/Invalid target_branch/i)
    expect(validateBranchName('appstore-stats')).toBe('appstore-stats')
    expect(validateBranchName('')).toBe('')
  })

  it('parses CLI flags and writes multiline GITHUB_OUTPUT cleanly', () => {
    const cfg = parseCliArgs(['--apps=123456', '--countries=kr', '--themes=apple-dark'])
    expect(cfg.apps).toEqual(['123456'])
    expect(cfg.countries).toEqual(['kr'])
    expect(cfg.themes).toEqual(['apple-dark'])
    expect(cfg.targetBranch).toBe('')

    const outDir = makeTempDir('gh-output-')
    const outFile = path.join(outDir, 'output.txt')
    writeFileSync(outFile, '', 'utf8')
    writeGitHubOutputs({ app_count: '3', files: 'a.svg\nb.svg' }, outFile)
    const written = readFileSync(outFile, 'utf8')
    expect(written).toContain('app_count=3\n')
    expect(written).toContain('files<<EOF_APPSTORE_STATS\na.svg\nb.svg\nEOF_APPSTORE_STATS\n')
  })
})

describe('publishSvgsToBranch (real local bare git remote)', () => {
  it('creates orphan branch, skips no-op commits, and preserves unrelated existing files', () => {
    const bareDir = makeTempDir('bare-repo-')
    execFileSync('git', ['init', '--bare', '-q'], { cwd: bareDir })

    // 1. Seed an existing unrelated file on branch "output" (simulating Platane/snk snake SVG)
    const seedDir = makeTempDir('seed-repo-')
    execFileSync('git', ['init', '-q'], { cwd: seedDir })
    execFileSync('git', ['config', 'user.name', 'tester'], { cwd: seedDir })
    execFileSync('git', ['config', 'user.email', 'tester@example.com'], { cwd: seedDir })
    execFileSync('git', ['checkout', '--orphan', 'output'], { cwd: seedDir })
    writeFileSync(path.join(seedDir, 'github-contribution-grid-snake.svg'), '<svg/>', 'utf8')
    execFileSync('git', ['add', '.'], { cwd: seedDir })
    execFileSync('git', ['commit', '-m', 'seed snake'], { cwd: seedDir })
    execFileSync('git', ['remote', 'add', 'origin', bareDir], { cwd: seedDir })
    execFileSync('git', ['push', '-q', 'origin', 'HEAD:refs/heads/output'], { cwd: seedDir })

    // 2. Publish App Store SVGs to the same branch -> must preserve snake SVG
    const first = publishSvgsToBranch({
      files: [
        { filename: 'appstore-apple-light.svg', content: '<svg id="light"/>' },
        { filename: 'appstore-github-dark.svg', content: '<svg id="dark"/>' },
      ],
      targetBranch: 'output',
      commitMessage: 'chore: update App Store stats card',
      remoteUrl: bareDir,
    })

    expect(first.changed).toBe(true)
    const treeFiles = execFileSync('git', ['ls-tree', '--name-only', 'refs/heads/output'], {
      cwd: bareDir,
      encoding: 'utf8',
    })
      .trim()
      .split('\n')
      .sort()
    expect(treeFiles).toEqual([
      'appstore-apple-light.svg',
      'appstore-github-dark.svg',
      'github-contribution-grid-snake.svg',
    ])

    // 3. Re-publishing identical SVGs skips commit
    const second = publishSvgsToBranch({
      files: [
        { filename: 'appstore-apple-light.svg', content: '<svg id="light"/>' },
        { filename: 'appstore-github-dark.svg', content: '<svg id="dark"/>' },
      ],
      targetBranch: 'output',
      commitMessage: 'chore: update App Store stats card',
      remoteUrl: bareDir,
    })
    expect(second.changed).toBe(false)

    // 4. Publishing to brand-new orphan branch "appstore-stats" works cleanly
    const fresh = publishSvgsToBranch({
      files: [{ filename: 'appstore-apple-light.svg', content: '<svg id="fresh"/>' }],
      targetBranch: 'appstore-stats',
      commitMessage: 'chore: initial card',
      remoteUrl: bareDir,
    })
    expect(fresh.changed).toBe(true)
    expect(sanitizeSecret('https://x-access-token:tok123@github.com', 'tok123')).toBe(
      'https://x-access-token:***@github.com'
    )
  })
})

describe('runCardGeneration end-to-end', () => {
  it('fetches iTunes data, inlines Base64 PNG icons, writes valid SVGs, and publishes to branch', async () => {
    const outDir = makeTempDir('out-cards-')
    const bareDir = makeTempDir('e2e-bare-')
    execFileSync('git', ['init', '--bare', '-q'], { cwd: bareDir })

    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      if (url.includes('itunes.apple.com/lookup')) {
        return new Response(
          JSON.stringify({
            resultCount: 1,
            results: [
              {
                wrapperType: 'track',
                kind: 'software',
                trackId: 123456,
                trackName: 'SwiftCraft & Co',
                artistName: 'SeungJin',
                primaryGenreName: 'Developer Tools',
                artworkUrl100: 'https://is1-ssl.mzstatic.com/100x100bb.png',
                version: '1.2.0',
                minimumOsVersion: '17.0',
                releaseDate: '2025-01-10T00:00:00Z',
                averageUserRating: 4.9,
                userRatingCount: 42,
                supportedDevices: ['iPhone15Pro-iPhone15Pro', 'iPadPro-iPadPro'],
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }
      return new Response(PNG_BYTES, { status: 200, headers: { 'content-type': 'image/png' } })
    })

    const config = parseActionConfig({
      INPUT_APPS: '123456',
      INPUT_COUNTRIES: 'kr',
      INPUT_THEMES: 'apple-light,github-dark',
      INPUT_OUTPUT_DIR: outDir,
      INPUT_TARGET_BRANCH: 'appstore-stats',
    })

    const result = await runCardGeneration(config, {
      fetchImpl: mockFetch as typeof fetch,
      remoteUrlOverride: bareDir,
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    })

    expect(result.usedFallback).toBe(false)
    expect(result.writtenPaths).toHaveLength(2)
    expect(result.publishResult?.changed).toBe(true)

    for (const filePath of result.writtenPaths) {
      const svg = readFileSync(filePath, 'utf8')
      expect(XMLValidator.validate(svg)).toBe(true)
      expect(svg).toContain('data:image/png;base64,')
      expect(svg).toContain('SwiftCraft &amp; Co')
      expect(svg).not.toContain('https://is1-ssl.mzstatic.com')
    }
  })

  it('writes valid fallback error cards when fallback_on_error is true', async () => {
    const outDir = makeTempDir('fallback-cards-')
    const mockFetch = vi.fn(async () => new Response('Server down', { status: 503 }))

    const config = parseActionConfig({
      INPUT_APPS: '999999',
      INPUT_THEMES: 'apple-light',
      INPUT_OUTPUT_DIR: outDir,
      INPUT_TARGET_BRANCH: '',
      INPUT_FALLBACK_ON_ERROR: 'true',
    })

    const result = await runCardGeneration(config, {
      fetchImpl: mockFetch as typeof fetch,
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    })

    expect(result.usedFallback).toBe(true)
    const svg = readFileSync(result.writtenPaths[0]!, 'utf8')
    expect(XMLValidator.validate(svg)).toBe(true)
    expect(svg).toContain('App Store Stats Unavailable')
  })
})
