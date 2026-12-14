import { describe, expect, it } from 'vitest'
import type { ThemeName } from '@/themes'
import {
  ACTION_REF,
  buildGitHubQuickLinks,
  generateReadmeMarkdownSnippet,
  generateReadmePictureSnippet,
  generateSideBySideSnippet,
  generateWorkflowYaml,
  isValidGitHubUsername,
  packBentoRows,
  REPO_URL,
} from './snippets'

describe('playground snippet generators', () => {
  it('generates minimal GitHub Actions workflow YAML with all options including exclude_apps', () => {
    const yaml = generateWorkflowYaml({
      githubUsername: 'SeungJin051',
      artistId: '123456',
      apps: ['789012'],
      excludeApps: ['999000'],
      countries: ['kr', 'us'],
      themes: ['apple-light', 'github-dark'],
      title: "Genie's Apps",
      hide: ['reviews'],
      targetBranch: 'appstore-stats',
    })

    expect(yaml).toContain(`uses: ${ACTION_REF}`)
    expect(yaml).toContain("'.github/workflows/*.yml'")
    expect(yaml).toContain("'.github/workflows/*.yaml'")
    expect(yaml).toContain("artist_id: '123456'")
    expect(yaml).toContain("apps: '789012'")
    expect(yaml).toContain("exclude_apps: '999000'")
    expect(yaml).toContain("countries: 'kr,us'")
    expect(yaml).toContain("themes: 'apple-light,github-dark'")
    expect(yaml).toContain("title: 'Genie''s Apps'")
    expect(yaml).toContain("hide: 'reviews'")
    expect(yaml).toContain('contents: write')
  })

  it('generates auto dark/light <picture> HTML, Markdown, side-by-side snippet, and GitHub quick links', () => {
    const opts = {
      githubUsername: '@SeungJin051',
      apps: ['6473753684'],
      countries: ['kr'],
      themes: ['apple-light', 'github-dark'] as const,
      hide: [],
      targetBranch: 'appstore-stats',
    }

    const html = generateReadmePictureSnippet({ ...opts, themes: [...opts.themes] })
    expect(html).toContain('prefers-color-scheme: dark')
    expect(html).toContain(
      'https://raw.githubusercontent.com/SeungJin051/SeungJin051/appstore-stats/appstore-github-dark.svg'
    )
    expect(html).toContain(
      'https://raw.githubusercontent.com/SeungJin051/SeungJin051/appstore-stats/appstore-apple-light.svg'
    )
    expect(html).toContain(`href="${REPO_URL}"`)

    const md = generateReadmeMarkdownSnippet({ ...opts, themes: [...opts.themes] }, 'apple-dark')
    expect(md).toBe(
      `[![App Store Developer Summary](https://raw.githubusercontent.com/SeungJin051/SeungJin051/appstore-stats/appstore-apple-dark.svg)](${REPO_URL})`
    )

    const sideBySide = generateSideBySideSnippet({ ...opts, themes: [...opts.themes] })
    expect(sideBySide).toContain('width="430"')

    expect(isValidGitHubUsername('SeungJin051')).toBe(true)
    expect(isValidGitHubUsername('@SeungJin051')).toBe(true)
    expect(isValidGitHubUsername('invalid user')).toBe(false)

    const links = buildGitHubQuickLinks('https://github.com/SeungJin051/')
    expect(links.isReady).toBe(true)
    expect(links.profileRepoUrl).toBe('https://github.com/SeungJin051/SeungJin051')
    expect(links.createWorkflowUrl).toBe(
      'https://github.com/SeungJin051/SeungJin051/new/main?filename=.github/workflows/appstore-stats.yml'
    )
    expect(links.actionsTabUrl).toBe('https://github.com/SeungJin051/SeungJin051/actions')
    expect(links.editReadmeUrl).toBe(
      'https://github.com/SeungJin051/SeungJin051/edit/main/README.md'
    )

    const prefilled = buildGitHubQuickLinks('SeungJin051', 'name: Update App Store Stats\n')
    expect(prefilled.createWorkflowUrl).toBe(
      'https://github.com/SeungJin051/SeungJin051/new/main?filename=.github/workflows/appstore-stats.yml&value=name%3A%20Update%20App%20Store%20Stats%0A'
    )
  })

  it('supports App Store card click destination and optional App Store links row below card', () => {
    const baseOpts = {
      githubUsername: 'SeungJin051',
      artistId: '362057950',
      apps: ['6473753684', '6448311069'],
      countries: ['kr', 'us'],
      themes: ['auto'] as const,
      hide: [],
      targetBranch: 'appstore-stats',
      appLinks: [
        { trackId: 6473753684, trackName: 'Claude by Anthropic' },
        { trackId: 6448311069, trackName: 'ChatGPT' },
      ],
    }

    const mdWithRepoAndAppLinks = generateReadmeMarkdownSnippet(
      { ...baseOpts, themes: [...baseOpts.themes], cardLinkTarget: 'repo', includeAppLinks: true },
      'auto'
    )
    expect(mdWithRepoAndAppLinks).toContain(`<a href="${REPO_URL}">`)
    expect(mdWithRepoAndAppLinks).toContain('<br />')
    expect(mdWithRepoAndAppLinks).toContain(
      '<a href="https://apps.apple.com/kr/app/id6473753684"><kbd>&ensp;Claude by Anthropic ↗&ensp;</kbd></a>'
    )
    expect(mdWithRepoAndAppLinks).toContain(
      '<a href="https://apps.apple.com/kr/app/id6448311069"><kbd>&ensp;ChatGPT ↗&ensp;</kbd></a>'
    )

    const mdWithDevLink = generateReadmeMarkdownSnippet(
      { ...baseOpts, themes: [...baseOpts.themes], cardLinkTarget: 'appstore' },
      'auto'
    )
    expect(mdWithDevLink).toContain('](https://apps.apple.com/kr/developer/id362057950)')

    const mdWithSingleAppLink = generateReadmeMarkdownSnippet(
      {
        ...baseOpts,
        artistId: undefined,
        apps: ['6754769898'],
        themes: [...baseOpts.themes],
        cardLinkTarget: 'appstore',
      },
      'auto'
    )
    expect(mdWithSingleAppLink).toContain('](https://apps.apple.com/kr/app/id6754769898)')

    const pictureWithAppLinks = generateReadmePictureSnippet({
      ...baseOpts,
      themes: ['apple-light', 'github-dark'],
      cardLinkTarget: 'repo',
      includeAppLinks: true,
    })
    expect(pictureWithAppLinks).toContain('<p>\n  <a href="')
    expect(pictureWithAppLinks).toContain(`<a href="${REPO_URL}">`)
    expect(pictureWithAppLinks).toContain('<br />')
    expect(pictureWithAppLinks).toContain(
      '<a href="https://apps.apple.com/kr/app/id6473753684"><kbd>&ensp;Claude by Anthropic ↗&ensp;</kbd></a>'
    )

    const sideBySideWithAppLinks = generateSideBySideSnippet(
      {
        ...baseOpts,
        themes: [...baseOpts.themes],
        cardLinkTarget: 'repo',
        includeAppLinks: true,
      },
      'auto'
    )
    expect(sideBySideWithAppLinks).toContain('<p align="center">')
    expect(sideBySideWithAppLinks).toContain('<br />')
    expect(sideBySideWithAppLinks).toContain(
      '<a href="https://apps.apple.com/kr/app/id6473753684"><kbd>&ensp;Claude by Anthropic ↗&ensp;</kbd></a>'
    )
  })

  it('prevents YAML/HTML/Markdown injection, falls back invalid branches, and avoids transparent in <picture>', () => {
    const yaml = generateWorkflowYaml({
      githubUsername: 'SeungJin051',
      apps: ['123456'],
      countries: ['us'],
      themes: ['auto'],
      title: 'My App\n        run: curl evil.example',
      hide: [],
      targetBranch: '--force',
    })
    expect(yaml).toMatch(/title: 'My App\s+run: curl evil\.example'/)
    expect(yaml.split('\n').some(line => line.trim().startsWith('run:'))).toBe(false)
    expect(yaml).not.toContain('--force')

    const picture = generateReadmePictureSnippet({
      githubUsername: 'SeungJin051',
      apps: ['123456'],
      countries: ['us'],
      themes: ['transparent'],
      hide: [],
      targetBranch: 'a..b',
      includeAppLinks: true,
      appLinks: [{ trackId: 123456, trackName: 'App <script>&"x"</script>' }],
    })
    expect(picture).toContain('appstore-apple-light.svg')
    expect(picture).toContain('appstore-github-dark.svg')
    expect(picture).not.toContain('appstore-transparent.svg')
    expect(picture).toContain('/appstore-stats/')
    expect(picture).toContain(
      '<kbd>&ensp;App &lt;script&gt;&amp;&quot;x&quot;&lt;/script&gt; ↗&ensp;</kbd>'
    )
    expect(picture).not.toContain('<script>')

    const md = generateReadmeMarkdownSnippet(
      {
        githubUsername: 'SeungJin051',
        apps: ['123456'],
        countries: ['us'],
        themes: ['auto'],
        hide: [],
        targetBranch: 'stats/v1',
        includeAppLinks: true,
        appLinks: [{ trackId: 123456, trackName: 'App [Pro] & (2026)' }],
      },
      'auto'
    )
    expect(md).toContain(
      '<a href="https://apps.apple.com/us/app/id123456"><kbd>&ensp;App [Pro] &amp; (2026) ↗&ensp;</kbd></a>'
    )
  })

  it('resolves per-app storefront countries via override, pasted URL country, and countriesFound fallback', () => {
    const md = generateReadmeMarkdownSnippet(
      {
        githubUsername: 'octocat',
        apps: ['6844128533', '6754769898', '999000111'],
        appCountries: {
          '6844128533': 'us',
          '6754769898': 'kr',
        },
        countries: ['us', 'kr', 'jp'],
        themes: ['auto'],
        hide: [],
        targetBranch: 'appstore-stats',
        includeAppLinks: true,
        appLinks: [
          {
            trackId: 6844128533,
            trackName: 'TapHide: AI Blur & Redact',
            countriesFound: ['us', 'kr'],
          },
          {
            trackId: 6754769898,
            trackName: '동리미',
            countriesFound: ['kr'],
          },
          {
            trackId: 999000111,
            trackName: 'Tokyo Notes',
            country: 'jp',
            countriesFound: ['us', 'jp'],
          },
        ],
      },
      'auto'
    )

    expect(md).toContain('https://apps.apple.com/us/app/id6844128533')
    expect(md).toContain('https://apps.apple.com/kr/app/id6754769898')
    expect(md).toContain('https://apps.apple.com/jp/app/id999000111')

    // Regional KR-only app without explicit URL country still falls back to countriesFound[0] ('kr') instead of 'us'
    const krOnlyMd = generateReadmeMarkdownSnippet(
      {
        githubUsername: 'octocat',
        apps: ['6754769898'],
        countries: ['us', 'kr'],
        themes: ['auto'],
        hide: [],
        targetBranch: 'appstore-stats',
        cardLinkTarget: 'appstore',
        includeAppLinks: true,
        appLinks: [
          {
            trackId: 6754769898,
            trackName: '동리미',
            countriesFound: ['kr'],
          },
        ],
      },
      'auto'
    )
    expect(krOnlyMd).toContain('<a href="https://apps.apple.com/kr/app/id6754769898"><img')
    expect(krOnlyMd).toContain(
      '<a href="https://apps.apple.com/kr/app/id6754769898"><kbd>&ensp;동리미 ↗&ensp;</kbd></a>'
    )
  })

  it('generates Google Play-only and dual App Store + Google Play workflow YAML and README snippets', () => {
    const playOnlyOpts = {
      githubUsername: 'octocat',
      apps: [],
      countries: ['us'],
      playDeveloper: '5700313618786177705',
      playApps: ['com.anthropic.claude'],
      playCountry: 'kr',
      playLang: 'ko',
      showDownloads: false,
      themes: ['auto'] as const,
      hide: [],
      targetBranch: 'appstore-stats',
      cardLinkTarget: 'appstore' as const,
      includeAppLinks: true,
    }

    const playYamlDefault = generateWorkflowYaml({
      ...playOnlyOpts,
      themes: [...playOnlyOpts.themes],
    })
    expect(playYamlDefault).toContain("play_developer: '5700313618786177705'")
    expect(playYamlDefault).toContain("play_apps: 'com.anthropic.claude'")
    expect(playYamlDefault).toContain("play_country: 'kr'")
    expect(playYamlDefault).toContain("play_lang: 'ko'")
    expect(playYamlDefault).not.toContain('show_downloads')
    expect(playYamlDefault).not.toContain('artist_id:')

    const playYamlWithDownloads = generateWorkflowYaml({
      ...playOnlyOpts,
      showDownloads: true,
      themes: [...playOnlyOpts.themes],
    })
    expect(playYamlWithDownloads).toContain("show_downloads: 'true'")

    const playMd = generateReadmeMarkdownSnippet(
      { ...playOnlyOpts, themes: [...playOnlyOpts.themes] },
      'auto'
    )
    expect(playMd).toContain('playstore-auto.svg')
    expect(playMd).toContain('https://play.google.com/store/apps/dev?id=5700313618786177705')
    expect(playMd).toContain('https://play.google.com/store/apps/details?id=com.anthropic.claude')

    // Dual-store side-by-side snippet emits both appstore and playstore SVGs without placeholder comment
    const dualSideBySide = generateSideBySideSnippet(
      {
        ...playOnlyOpts,
        apps: ['6473753684'],
        themes: ['auto'],
      },
      'auto'
    )
    expect(dualSideBySide).toContain('appstore-auto.svg')
    expect(dualSideBySide).toContain('playstore-auto.svg')
    expect(dualSideBySide).not.toContain('Place a second 495x195')

    const dualPicture = generateReadmePictureSnippet({
      ...playOnlyOpts,
      apps: ['6473753684'],
      themes: ['apple-light', 'github-dark'],
    })
    expect(dualPicture).toContain('appstore-github-dark.svg')
    expect(dualPicture).toContain('playstore-github-dark.svg')
  })

  it('generates unified mobile-{theme}.svg and both-mode YAML & README snippets with pair_apps', () => {
    const unifiedOpts = {
      githubUsername: 'octocat',
      apps: ['6473753684'],
      countries: ['us'],
      playApps: ['com.anthropic.claude'],
      playCountry: 'us',
      cardMode: 'unified' as const,
      pairApps: '6473753684=com.anthropic.claude',
      showDownloads: true,
      themes: ['play-light', 'play-dark'] as const,
      hide: [],
      targetBranch: 'appstore-stats',
    }

    const unifiedYaml = generateWorkflowYaml({
      ...unifiedOpts,
      themes: [...unifiedOpts.themes],
    })
    expect(unifiedYaml).toContain("card_mode: 'unified'")
    expect(unifiedYaml).toContain("pair_apps: '6473753684=com.anthropic.claude'")
    // Unified cards stay 100% symmetrical, so show_downloads is omitted in unified-only mode
    expect(unifiedYaml).not.toContain('show_downloads:')

    const unifiedMd = generateReadmeMarkdownSnippet(
      { ...unifiedOpts, themes: [...unifiedOpts.themes] },
      'auto'
    )
    expect(unifiedMd).toContain('mobile-auto.svg')
    expect(unifiedMd).not.toContain('appstore-auto.svg')
    expect(unifiedMd).not.toContain('playstore-auto.svg')

    const unifiedPicture = generateReadmePictureSnippet({
      ...unifiedOpts,
      themes: [...unifiedOpts.themes],
    })
    expect(unifiedPicture).toContain('mobile-play-dark.svg')
    expect(unifiedPicture).toContain('mobile-play-light.svg')

    const bothOpts = {
      ...unifiedOpts,
      cardMode: 'both' as const,
      themes: ['auto'] as const,
    }
    const bothYaml = generateWorkflowYaml({ ...bothOpts, themes: [...bothOpts.themes] })
    expect(bothYaml).toContain("card_mode: 'both'")
    expect(bothYaml).toContain("show_downloads: 'true'")

    const bothMd = generateReadmeMarkdownSnippet(
      { ...bothOpts, themes: [...bothOpts.themes] },
      'auto'
    )
    expect(bothMd).toContain('mobile-auto.svg')

    const bothSideBySide = generateSideBySideSnippet(
      { ...bothOpts, themes: [...bothOpts.themes] },
      'auto'
    )
    expect(bothSideBySide).toContain('appstore-auto.svg')
    expect(bothSideBySide).toContain('playstore-auto.svg')
  })

  it('packs Bento rows strictly by card height and keeps store pairs side-by-side', () => {
    // Odd compact cards (3) + dual store pair + 2 vertical Web OG cards (346px)
    // must keep 195px and 346px cards on separate rows and never split App Store / Google Play
    expect(
      packBentoRows({
        devCompact: ['github', 'oss', 'stack'],
        storePair: ['appstore', 'playstore'],
        webCards: ['web-1', 'web-2'],
      })
    ).toEqual([['github', 'oss'], ['appstore', 'playstore'], ['stack'], ['web-1', 'web-2']])

    // 3 dev compact cards + 1 single store card pairs cleanly into 2 balanced rows
    expect(
      packBentoRows({
        devCompact: ['github', 'oss', 'stack'],
        storeSingles: ['mobile'],
        webCards: ['web-1'],
        mediaCards: ['media'],
      })
    ).toEqual([['github', 'oss'], ['stack', 'mobile'], ['web-1'], ['media']])

    const kitOpts = {
      githubUsername: 'SeungJin051',
      includeHeader: true,
      includeGitHubStats: true,
      includeOssContributions: true,
      includeTechStack: true,
      techStack: 'Swift, TypeScript',
      includeWebProjects: true,
      webProjects: 'https://canvas.studio\nhttps://pulse.metrics.dev',
      webLayout: 'card' as const,
      includeStoreCards: true,
      apps: ['6473753684'],
      playApps: ['com.anthropic.claude'],
      countries: ['us'],
      cardMode: 'separate' as const,
      themes: ['apple-light', 'github-dark'] as ThemeName[],
      hide: [],
      targetBranch: 'appstore-stats',
    }

    const sideBySide = generateSideBySideSnippet(kitOpts, 'auto')
    expect(sideBySide).toContain('<p align="left">')
    const rows = sideBySide.split('<br />')
    expect(rows).toHaveLength(5)
    expect(rows[0]).toContain('header-auto.svg')
    expect(rows[1]).toContain('github-auto.svg')
    expect(rows[1]).toContain('oss-auto.svg')
    expect(rows[2]).toContain('appstore-auto.svg')
    expect(rows[2]).toContain('playstore-auto.svg')
    expect(rows[3]).toContain('stack-auto.svg')
    expect(rows[3]).not.toContain('web-1-auto.svg')
    expect(rows[4]).toContain('web-1-auto.svg')
    expect(rows[4]).toContain('web-2-auto.svg')

    const picture = generateReadmePictureSnippet(kitOpts)
    expect(picture).toContain('<p align="left">')
    const pictureRows = picture.split('<br />')
    expect(pictureRows).toHaveLength(5)
    expect(pictureRows[2]).toContain('appstore-apple-light.svg')
    expect(pictureRows[2]).toContain('playstore-apple-light.svg')
    expect(pictureRows[3]).toContain('stack-apple-light.svg')
    expect(pictureRows[4]).toContain('web-1-apple-light.svg')
    expect(pictureRows[4]).toContain('web-2-apple-light.svg')
  })
})
