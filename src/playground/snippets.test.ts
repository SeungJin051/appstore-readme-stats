import { describe, expect, it } from 'vitest'
import {
  ACTION_REF,
  buildGitHubQuickLinks,
  generateReadmeMarkdownSnippet,
  generateReadmePictureSnippet,
  generateSideBySideSnippet,
  generateWorkflowYaml,
  isValidGitHubUsername,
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
})
