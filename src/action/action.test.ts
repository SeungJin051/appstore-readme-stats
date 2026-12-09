import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { XMLValidator } from 'fast-xml-parser'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  escapeGitHubCommandData,
  formatActionError,
  parseActionConfig,
  parseCliArgs,
  validateBranchName,
  validateOutputDir,
  writeGitHubOutputs,
} from './config'
import { buildGitAuthEnv, buildRemoteUrl, publishSvgsToBranch, sanitizeSecret } from './publish'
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

  it('rejects unsafe branch names and git check-ref-format edge cases', () => {
    for (const invalid of [
      '--force',
      'a..b',
      'HEAD',
      '@',
      'branch.lock',
      'foo/.bar',
      'foo//bar',
      'foo/bar/',
      'foo@{0}',
    ]) {
      expect(() => validateBranchName(invalid)).toThrow(/Invalid target_branch/i)
    }
    expect(validateBranchName('appstore-stats')).toBe('appstore-stats')
    expect(validateBranchName('stats/v1')).toBe('stats/v1')
    expect(validateBranchName('')).toBe('')
  })

  it('rejects output_dir path traversal outside workspace unless explicitly allowed', () => {
    expect(() => validateOutputDir('../escape')).toThrow(/must stay inside the workspace/i)
    expect(() => validateOutputDir('/tmp/outside')).toThrow(/must stay inside the workspace/i)
    expect(() => validateOutputDir('dist\nbad')).toThrow(/control characters/i)
    expect(validateOutputDir('dist/cards')).toBe('dist/cards')
    expect(validateOutputDir('/tmp/outside', { allowOutsideCwd: true })).toBe('/tmp/outside')
  })

  it('rejects invalid boolean and server URL inputs cleanly', () => {
    expect(() =>
      parseActionConfig({ INPUT_APPS: '123456', INPUT_FALLBACK_ON_ERROR: 'yes' })
    ).toThrow(/Invalid boolean input/i)
    expect(() =>
      parseActionConfig({ INPUT_APPS: '123456', GITHUB_SERVER_URL: 'file:///etc/passwd' })
    ).toThrow(/Invalid GITHUB_SERVER_URL protocol/i)
  })

  it('parses CLI flags including empty values and writes random-delimited GITHUB_OUTPUT cleanly', () => {
    const cfg = parseCliArgs([
      '--apps=123456',
      '--countries=kr',
      '--themes=apple-dark',
      '--title',
      '',
    ])
    expect(cfg.apps).toEqual(['123456'])
    expect(cfg.countries).toEqual(['kr'])
    expect(cfg.themes).toEqual(['apple-dark'])
    expect(cfg.title).toBeUndefined()
    expect(cfg.targetBranch).toBe('')

    const outDir = makeTempDir('gh-output-')
    const outFile = path.join(outDir, 'output.txt')
    writeFileSync(outFile, '', 'utf8')
    writeGitHubOutputs({ app_count: '3', files: 'a.svg\nb.svg' }, outFile)
    const written = readFileSync(outFile, 'utf8')
    expect(written).toContain('app_count=3\n')
    expect(written).toMatch(/files<<(ghadelimiter_[0-9a-f-]+)\na\.svg\nb\.svg\n\1\n/)
    expect(() => writeGitHubOutputs({ 'bad key': '1' }, outFile)).toThrow(
      /Invalid GitHub output key/i
    )
  })

  it('formats ZodError into concise single-line GitHub Action command output', () => {
    let caught: unknown
    try {
      parseActionConfig({})
    } catch (err) {
      caught = err
    }
    const formatted = formatActionError(caught)
    expect(formatted).not.toContain('\n')
    expect(formatted).toContain('Provide at least one of artistId or apps')
    expect(escapeGitHubCommandData('100%\r\nline2')).toBe('100%25%0D%0Aline2')
  })
})

describe('git auth & secret sanitization', () => {
  it('builds credential-free remote URLs and appends GIT_CONFIG_COUNT Basic Auth header', () => {
    expect(buildRemoteUrl('https://github.com/', 'SeungJin051/SeungJin051')).toBe(
      'https://github.com/SeungJin051/SeungJin051.git'
    )
    expect(() => buildRemoteUrl('https://github.com', '../bad/repo')).toThrow(
      /Invalid GITHUB_REPOSITORY/i
    )

    const env = buildGitAuthEnv('https://github.com/', 'ghs_tok+123', {
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: 'safe.directory',
      GIT_CONFIG_VALUE_0: '*',
    })
    expect(env.GIT_CONFIG_COUNT).toBe('2')
    expect(env.GIT_CONFIG_KEY_0).toBe('safe.directory')
    expect(env.GIT_CONFIG_KEY_1).toBe('http.https://github.com/.extraHeader')
    const expectedB64 = Buffer.from('x-access-token:ghs_tok+123').toString('base64')
    expect(env.GIT_CONFIG_VALUE_1).toBe(`AUTHORIZATION: basic ${expectedB64}`)
  })

  it('masks raw, WHATWG URL.password, encodeURIComponent, and Base64 Basic Auth variants', () => {
    const secret = 'ghs_a/b+c:d@e'
    const encoded = encodeURIComponent(secret)
    const basic = Buffer.from(`x-access-token:${secret}`).toString('base64')
    const log = `raw=${secret} enc=${encoded} auth=basic ${basic} url=https://user:other@github.com`
    const masked = sanitizeSecret(log, secret)
    expect(masked).not.toContain(secret)
    expect(masked).not.toContain(encoded)
    expect(masked).not.toContain(basic)
    expect(masked).toContain('https://user:***@github.com')
  })
})

describe('publishSvgsToBranch (real local bare git remote)', () => {
  it('creates orphan branch, skips no-op commits, preserves unrelated files, ignores .gitignore & same-named tags', () => {
    const bareDir = makeTempDir('bare-repo-')
    execFileSync('git', ['init', '--bare', '-q'], { cwd: bareDir })

    // 1. Seed existing files (.gitignore ignoring *.svg + unrelated snake SVG) and an identically named tag
    const seedDir = makeTempDir('seed-repo-')
    execFileSync('git', ['init', '-q'], { cwd: seedDir })
    execFileSync('git', ['config', 'user.name', 'tester'], { cwd: seedDir })
    execFileSync('git', ['config', 'user.email', 'tester@example.com'], { cwd: seedDir })
    execFileSync('git', ['checkout', '--orphan', 'output'], { cwd: seedDir })
    writeFileSync(path.join(seedDir, '.gitignore'), '*.svg\n', 'utf8')
    writeFileSync(path.join(seedDir, 'github-contribution-grid-snake.svg'), '<svg/>', 'utf8')
    execFileSync('git', ['add', '-f', '.gitignore', 'github-contribution-grid-snake.svg'], {
      cwd: seedDir,
    })
    execFileSync('git', ['commit', '-m', 'seed snake'], { cwd: seedDir })
    execFileSync('git', ['tag', 'output'], { cwd: seedDir })
    execFileSync('git', ['remote', 'add', 'origin', bareDir], { cwd: seedDir })
    execFileSync('git', ['push', '-q', 'origin', 'HEAD:refs/heads/output', 'refs/tags/output'], {
      cwd: seedDir,
    })

    // 2. Publish App Store SVGs to the same branch -> must bypass .gitignore, disambiguate tag, and preserve snake SVG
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
      '.gitignore',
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

    const config = parseActionConfig(
      {
        INPUT_APPS: '123456',
        INPUT_COUNTRIES: 'kr',
        INPUT_THEMES: 'apple-light,github-dark',
        INPUT_OUTPUT_DIR: outDir,
        INPUT_TARGET_BRANCH: 'appstore-stats',
      },
      { allowOutsideCwd: true }
    )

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

  it('writes valid fallback error cards when fallback_on_error is true (on HTTP 503 and on 0 apps)', async () => {
    const outDir = makeTempDir('fallback-cards-')
    const mockFetch503 = vi.fn(async () => new Response('Server down', { status: 503 }))

    const config = parseActionConfig(
      {
        INPUT_APPS: '999999',
        INPUT_THEMES: 'apple-light',
        INPUT_OUTPUT_DIR: outDir,
        INPUT_TARGET_BRANCH: '',
        INPUT_FALLBACK_ON_ERROR: 'true',
      },
      { allowOutsideCwd: true }
    )

    const result503 = await runCardGeneration(config, {
      fetchImpl: mockFetch503 as typeof fetch,
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    })

    expect(result503.usedFallback).toBe(true)
    const svg503 = readFileSync(result503.writtenPaths[0]!, 'utf8')
    expect(XMLValidator.validate(svg503)).toBe(true)
    expect(svg503).toContain('App Store Stats Unavailable')

    const mockFetchEmpty = vi.fn(
      async () =>
        new Response(JSON.stringify({ resultCount: 0, results: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
    )
    const warnings: string[] = []
    const resultEmpty = await runCardGeneration(config, {
      fetchImpl: mockFetchEmpty as typeof fetch,
      logger: { info: () => {}, warn: msg => warnings.push(msg), error: () => {} },
    })
    expect(resultEmpty.usedFallback).toBe(true)
    expect(warnings.some(w => /No apps found/i.test(w))).toBe(true)
  })

  it('generates both App Store and Google Play SVGs together in one run and supports Google Play CLI flags', async () => {
    const cliCfg = parseCliArgs([
      '--play-developer=Google LLC',
      '--play-apps=com.anthropic.claude',
      '--play-country=kr',
      '--play-lang=ko',
      '--show-downloads=true',
    ])
    expect(cliCfg.playDeveloper).toBe('Google LLC')
    expect(cliCfg.playApps).toEqual(['com.anthropic.claude'])
    expect(cliCfg.playCountry).toBe('kr')
    expect(cliCfg.playLang).toBe('ko')
    expect(cliCfg.showDownloads).toBe(true)

    const outDir = makeTempDir('dual-cards-')
    const bareDir = makeTempDir('dual-bare-')
    execFileSync('git', ['init', '--bare', '-q'], { cwd: bareDir })

    const playHtml = `<!doctype html><html><head><script type="application/ld+json">${JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Claude by Anthropic',
        applicationCategory: 'PRODUCTIVITY',
        image: 'https://play-lh.googleusercontent.com/claudeIcon123',
        author: { '@type': 'Person', name: 'Anthropic PBC' },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '4.6',
          ratingCount: '985212',
        },
      }
    )}</script></head><body></body></html>`

    const requestedIconUrls: string[] = []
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
                trackId: 6473753684,
                trackName: 'Claude by Anthropic',
                artistName: 'Anthropic PBC',
                primaryGenreName: 'Productivity',
                artworkUrl100: 'https://is1-ssl.mzstatic.com/100x100bb.png',
                version: '1.26.0',
                minimumOsVersion: '18.0',
                releaseDate: '2024-05-01T00:00:00Z',
                averageUserRating: 4.8,
                userRatingCount: 350000,
                supportedDevices: ['iPhone15Pro-iPhone15Pro'],
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }
      if (url.includes('play.google.com/store/apps/details')) {
        return new Response(playHtml, { status: 200, headers: { 'content-type': 'text/html' } })
      }
      requestedIconUrls.push(url)
      return new Response(PNG_BYTES, { status: 200, headers: { 'content-type': 'image/png' } })
    })

    const config = parseActionConfig(
      {
        INPUT_APPS: '6473753684',
        INPUT_PLAY_APPS: 'com.anthropic.claude',
        INPUT_THEMES: 'auto',
        INPUT_OUTPUT_DIR: outDir,
        INPUT_TARGET_BRANCH: 'appstore-stats',
      },
      { allowOutsideCwd: true }
    )

    const result = await runCardGeneration(config, {
      fetchImpl: mockFetch as typeof fetch,
      remoteUrlOverride: bareDir,
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    })

    expect(result.usedFallback).toBe(false)
    expect(result.appStoreSummary?.totalApps).toBe(1)
    expect(result.playStoreSummary?.totalApps).toBe(1)
    expect(result.assets.map(a => a.filename)).toEqual(['appstore-auto.svg', 'playstore-auto.svg'])
    expect(requestedIconUrls).toContain(
      'https://play-lh.googleusercontent.com/claudeIcon123=s200-rp'
    )

    const appSvg = readFileSync(path.join(outDir, 'appstore-auto.svg'), 'utf8')
    const playSvg = readFileSync(path.join(outDir, 'playstore-auto.svg'), 'utf8')
    expect(XMLValidator.validate(appSvg)).toBe(true)
    expect(XMLValidator.validate(playSvg)).toBe(true)
    expect(appSvg).toContain('App Store')
    expect(playSvg).toContain('Google Play')
    expect(playSvg).toContain('data:image/png;base64,')
    expect(playSvg).not.toContain('play-lh.googleusercontent.com')

    const publishedFiles = execFileSync(
      'git',
      ['ls-tree', '--name-only', 'refs/heads/appstore-stats'],
      {
        cwd: bareDir,
        encoding: 'utf8',
      }
    )
      .trim()
      .split('\n')
      .sort()
    expect(publishedFiles).toEqual(['appstore-auto.svg', 'playstore-auto.svg'])
  })

  it('supports card_mode=unified, card_mode=both, pair_apps CLI/env parsing, and single-store warning fallback', async () => {
    const cliCfg = parseCliArgs([
      '--apps=6473753684',
      '--play-apps=com.anthropic.claude',
      '--card-mode=unified',
      '--pair-apps=6473753684=com.anthropic.claude',
    ])
    expect(cliCfg.cardMode).toBe('unified')
    expect(cliCfg.pairApps).toEqual([
      { appStoreId: '6473753684', playAppId: 'com.anthropic.claude' },
    ])

    expect(() =>
      parseActionConfig({ INPUT_APPS: '123456', INPUT_CARD_MODE: 'invalid-mode' })
    ).toThrow(/Invalid card_mode/i)

    const playHtml = `<!doctype html><html><head><script type="application/ld+json">${JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Claude by Anthropic',
        applicationCategory: 'PRODUCTIVITY',
        image: 'https://play-lh.googleusercontent.com/claudeIcon123',
        author: { '@type': 'Person', name: 'Anthropic PBC' },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '4.6',
          ratingCount: '985212',
        },
      }
    )}</script></head><body></body></html>`

    const iconFetches: string[] = []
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
                trackId: 6473753684,
                trackName: 'Claude by Anthropic',
                artistName: 'Anthropic PBC',
                primaryGenreName: 'Productivity',
                artworkUrl100: 'https://is1-ssl.mzstatic.com/100x100bb.png',
                version: '1.26.0',
                minimumOsVersion: '18.0',
                releaseDate: '2024-05-01T00:00:00Z',
                averageUserRating: 4.9,
                userRatingCount: 350000,
                supportedDevices: ['iPhone15Pro-iPhone15Pro'],
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }
      if (url.includes('play.google.com/store/apps/details')) {
        return new Response(playHtml, { status: 200, headers: { 'content-type': 'text/html' } })
      }
      iconFetches.push(url)
      return new Response(PNG_BYTES, { status: 200, headers: { 'content-type': 'image/png' } })
    })

    // 1. card_mode = unified -> emits ONLY mobile-auto.svg and fetches only 1 icon!
    const unifiedOutDir = makeTempDir('unified-cards-')
    const unifiedConfig = parseActionConfig(
      {
        INPUT_APPS: '6473753684',
        INPUT_PLAY_APPS: 'com.anthropic.claude',
        INPUT_CARD_MODE: 'unified',
        INPUT_PAIR_APPS: '6473753684=com.anthropic.claude',
        INPUT_THEMES: 'auto',
        INPUT_OUTPUT_DIR: unifiedOutDir,
        INPUT_TARGET_BRANCH: '',
      },
      { allowOutsideCwd: true }
    )
    const unifiedResult = await runCardGeneration(unifiedConfig, {
      fetchImpl: mockFetch as typeof fetch,
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    })

    expect(unifiedResult.usedFallback).toBe(false)
    expect(unifiedResult.unifiedSummary?.totalApps).toBe(1)
    expect(unifiedResult.assets.map(a => a.filename)).toEqual(['mobile-auto.svg'])
    expect(iconFetches).toHaveLength(1)

    const mobileSvg = readFileSync(path.join(unifiedOutDir, 'mobile-auto.svg'), 'utf8')
    expect(XMLValidator.validate(mobileSvg)).toBe(true)
    expect(mobileSvg).toContain('App Store · Google Play')
    expect(mobileSvg).toContain('4.9')
    expect(mobileSvg).toContain('4.6')
    expect(mobileSvg).toContain('data:image/png;base64,')

    // 2. card_mode = both -> emits appstore-auto.svg, playstore-auto.svg, AND mobile-auto.svg
    iconFetches.length = 0
    const bothOutDir = makeTempDir('both-cards-')
    const bothConfig = parseActionConfig(
      {
        INPUT_APPS: '6473753684',
        INPUT_PLAY_APPS: 'com.anthropic.claude',
        INPUT_CARD_MODE: 'both',
        INPUT_THEMES: 'auto',
        INPUT_OUTPUT_DIR: bothOutDir,
        INPUT_TARGET_BRANCH: '',
      },
      { allowOutsideCwd: true }
    )
    const bothResult = await runCardGeneration(bothConfig, {
      fetchImpl: mockFetch as typeof fetch,
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    })

    expect(bothResult.assets.map(a => a.filename)).toEqual([
      'appstore-auto.svg',
      'playstore-auto.svg',
      'mobile-auto.svg',
    ])
    // Only 2 icon fetches (Apple + Play), reused by unified without a 3rd fetch!
    expect(iconFetches).toHaveLength(2)

    // 3. card_mode = unified with only App Store configured -> logs warning and emits appstore-auto.svg
    const singleOutDir = makeTempDir('single-unified-warn-')
    const warnings: string[] = []
    const singleWarnConfig = parseActionConfig(
      {
        INPUT_APPS: '6473753684',
        INPUT_CARD_MODE: 'unified',
        INPUT_THEMES: 'auto',
        INPUT_OUTPUT_DIR: singleOutDir,
        INPUT_TARGET_BRANCH: '',
      },
      { allowOutsideCwd: true }
    )
    const singleWarnResult = await runCardGeneration(singleWarnConfig, {
      fetchImpl: mockFetch as typeof fetch,
      logger: { info: () => {}, warn: msg => warnings.push(msg), error: () => {} },
    })

    expect(warnings.some(w => /requires both App Store and Google Play/i.test(w))).toBe(true)
    expect(singleWarnResult.assets.map(a => a.filename)).toEqual(['appstore-auto.svg'])
  })
})
