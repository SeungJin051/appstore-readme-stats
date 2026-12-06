import { describe, expect, it } from 'vitest'
import {
  ACTION_REF,
  buildGitHubQuickLinks,
  generateReadmeMarkdownSnippet,
  generateReadmePictureSnippet,
  generateSideBySideSnippet,
  generateWorkflowYaml,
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
    expect(sideBySide).toContain('width="49%" valign="top"')

    const links = buildGitHubQuickLinks('@SeungJin051')
    expect(links.isReady).toBe(true)
    expect(links.createWorkflowUrl).toBe(
      'https://github.com/SeungJin051/SeungJin051/new/main?filename=.github/workflows/appstore-stats.yml'
    )
    expect(links.actionsTabUrl).toBe('https://github.com/SeungJin051/SeungJin051/actions')
    expect(links.editReadmeUrl).toBe(
      'https://github.com/SeungJin051/SeungJin051/edit/main/README.md'
    )
  })
})
