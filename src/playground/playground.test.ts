import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderWebProjectCard } from '@/card/renderWebProjectCard'
import { parseMediaItems } from '@/services/media/schema'
import { buildLocalRepoPath } from './mediaUpload'
import { generateWorkflowYaml } from './snippets'
import {
  fetchLiveWebPreviewMeta,
  normalizeWebProjectUrl,
  parseGitHubRepoUrl,
  serializeWebProjectItems,
} from './webIconPreview'

const ROOT_DIR = path.resolve(__dirname, '../..')

describe('Apple Bento Studio regression guards', () => {
  it('never re-introduces max-width: 495px cap on .svg-stage svg in playground CSS', () => {
    const css = fs.readFileSync(path.join(ROOT_DIR, 'src/playground/index.css'), 'utf8')
    const svgStageBlock = css.match(/\.svg-stage\s+svg\s*\{[^}]*\}/)?.[0] ?? ''
    expect(svgStageBlock).toContain('width: 100%')
    expect(svgStageBlock).not.toMatch(/max-width\s*:\s*495px/i)
  })

  it('keeps App.tsx modular by delegating UI sections to dedicated studio components', () => {
    const appSource = fs.readFileSync(path.join(ROOT_DIR, 'src/playground/App.tsx'), 'utf8')
    const lineCount = appSource.split('\n').length
    expect(lineCount).toBeLessThan(1600)
    expect(appSource).toContain("from './components/StudioHeader'")
    expect(appSource).toContain("from './components/InspectorPanel'")
    expect(appSource).toContain("from './components/BentoPreviewCanvas'")
    expect(appSource).toContain("from './components/SetupSection'")
    expect(appSource).toContain("from './webIconPreview'")
  })

  it('keeps SetupSection steps in natural 1 -> 2 -> 3 reading order', () => {
    const setupSource = fs.readFileSync(
      path.join(ROOT_DIR, 'src/playground/components/SetupSection.tsx'),
      'utf8'
    )
    const idx1 = setupSource.indexOf('{t.step1Title}')
    const idx2 = setupSource.indexOf('{t.step2Title}')
    const idx3 = setupSource.indexOf('{t.step3Title}')
    expect(idx1).toBeGreaterThan(-1)
    expect(idx2).toBeGreaterThan(idx1)
    expect(idx3).toBeGreaterThan(idx2)
  })

  it('normalizes pasted web URLs and serializes URL-only items cleanly without :: noise', () => {
    expect(normalizeWebProjectUrl('linear.app')).toBe('https://linear.app')
    expect(normalizeWebProjectUrl('http://vercel.com/docs')).toBe('https://vercel.com/docs')
    expect(normalizeWebProjectUrl('localhost:3000')).toBeNull()
    expect(parseGitHubRepoUrl('https://github.com/SeungJin051/appstore-readme-stats')).toEqual({
      owner: 'SeungJin051',
      repo: 'appstore-readme-stats',
    })
    expect(serializeWebProjectItems([{ url: 'https://linear.app' }])).toBe('https://linear.app')
    expect(
      serializeWebProjectItems([
        { url: 'https://linear.app', title: 'Linear', description: 'Issue tracker' },
      ])
    ).toBe('https://linear.app :: Linear :: Issue tracker')
  })

  it('fetches live Web OG preview metadata via GitHub REST API and Microlink with WebP guard', async () => {
    const mockGhFetch = (async () =>
      new Response(
        JSON.stringify({
          full_name: 'SeungJin051/appstore-readme-stats',
          description: 'Zero-server Apple Bento README Kit',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )) as unknown as typeof fetch

    const ghMeta = await fetchLiveWebPreviewMeta(
      'https://github.com/SeungJin051/appstore-readme-stats',
      mockGhFetch
    )
    expect(ghMeta).toEqual({
      status: 'loaded',
      title: 'SeungJin051/appstore-readme-stats',
      description: 'Zero-server Apple Bento README Kit',
      siteName: 'GitHub',
      ogImageUrl: 'https://opengraph.githubassets.com/1/SeungJin051/appstore-readme-stats',
      faviconUrl: 'https://github.com/fluidicon.png',
    })

    const mockMicrolinkFetch = (async () =>
      new Response(
        JSON.stringify({
          status: 'success',
          data: {
            title: 'Linear – Plan and build products',
            description: 'Purpose-built tool for planning and building products.',
            publisher: 'Linear',
            image: { url: 'https://linear.app/og.png' },
            logo: { url: 'https://linear.app/icon.webp' }, // WebP must be skipped per Guardrail #2
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )) as unknown as typeof fetch

    const webMeta = await fetchLiveWebPreviewMeta('https://linear.app', mockMicrolinkFetch)
    expect(webMeta).toEqual({
      status: 'loaded',
      title: 'Linear – Plan and build products',
      description: 'Purpose-built tool for planning and building products.',
      siteName: 'Linear',
      ogImageUrl: 'https://linear.app/og.png',
      faviconUrl: undefined,
    })
  })

  it('parses GitHub pasted Markdown and HTML image snippets in media_items', () => {
    const slides = parseMediaItems(
      [
        '![Desk Setup](https://github.com/user-attachments/assets/abc-123.png)',
        '<img width="800" alt="Studio" src="https://github.com/user-attachments/assets/def-456.jpg" /> :: Custom Title :: Caption text',
        'assets/my-photo.jpg :: Local Photo :: Served from repo',
      ].join('\n')
    )
    expect(slides).toHaveLength(3)
    expect(slides[0]).toEqual({
      src: 'https://github.com/user-attachments/assets/abc-123.png',
      title: 'Desk Setup',
      description: undefined,
    })
    expect(slides[1]).toEqual({
      src: 'https://github.com/user-attachments/assets/def-456.jpg',
      title: 'Custom Title',
      description: 'Caption text',
    })
    expect(slides[2]).toEqual({
      src: 'assets/my-photo.jpg',
      title: 'Local Photo',
      description: 'Served from repo',
    })
  })

  it('automatically adds actions/checkout@v4 when media_items uses local repository paths', () => {
    const yaml = generateWorkflowYaml({
      githubUsername: 'octocat',
      includeStoreCards: false,
      includeMedia: true,
      mediaItems: 'assets/desk.jpg :: Workspace :: Late night coding',
      apps: [],
      countries: ['us'],
      themes: ['auto'],
      hide: [],
      targetBranch: 'appstore-stats',
    })
    expect(yaml).toContain('uses: actions/checkout@v4')
    expect(yaml).toContain("- 'assets/**'")

    const remoteYaml = generateWorkflowYaml({
      githubUsername: 'octocat',
      includeStoreCards: false,
      includeMedia: true,
      mediaItems: 'https://example.com/photo.jpg :: Workspace',
      apps: [],
      countries: ['us'],
      themes: ['auto'],
      hide: [],
      targetBranch: 'appstore-stats',
    })
    expect(remoteYaml).not.toContain('uses: actions/checkout@v4')
  })

  it('builds safe ASCII repo paths while preserving friendly Unicode titles for dropped photos', () => {
    expect(buildLocalRepoPath('My_Desk_Setup.PNG', 0)).toEqual({
      repoPath: 'assets/my-desk-setup.jpg',
      title: 'My Desk Setup',
    })
    expect(buildLocalRepoPath('내 책상 사진.png', 1)).toEqual({
      repoPath: 'assets/photo-2.jpg',
      title: '내 책상 사진',
    })
  })

  it('wraps long Web OG titles/descriptions cleanly and enforces external-icon guardrails', () => {
    const longInput = {
      url: 'https://canvas.studio/docs/spatial-canvas-engine',
      domain: 'canvas.studio',
      siteName: 'Canvas Studio',
      title: 'Canvas Studio — Ultra-Low-Latency Spatial Design Environment for Web Teams',
      description:
        'Build interactive prototypes, live design tokens, and production-ready React components in one zero-latency browser canvas without leaving your workflow.',
      ogImageUrl: 'https://canvas.studio/og.png',
      faviconUrl: 'https://canvas.studio/apple-touch-icon.png',
      layout: 'card' as const,
    }

    // Default README mode must block external https:// images (Guardrail #1)
    const readmeSvg = renderWebProjectCard(longInput, { theme: 'auto' })
    expect(readmeSvg).not.toMatch(/<image[^>]+href="https?:\/\//i)
    expect(readmeSvg).not.toContain('font-weight="500"')
    expect(readmeSvg).toContain('…')

    // Playground preview mode allows verified https:// favicon & ogImage
    const previewSvg = renderWebProjectCard(longInput, {
      theme: 'apple-light',
      allowExternalIcons: true,
    })
    expect(previewSvg).toContain('href="https://canvas.studio/og.png"')
    expect(previewSvg).toContain('href="https://canvas.studio/apple-touch-icon.png"')

    const wideSvg = renderWebProjectCard(
      { ...longInput, layout: 'wide' },
      { theme: 'github-dark', allowExternalIcons: true }
    )
    expect(wideSvg).toContain('width="868" height="248"')
    expect(wideSvg).toContain('…')
    expect(wideSvg).not.toContain('font-weight="500"')
  })

  it('keeps all committed demo SVGs compliant with Guardrails #1 & #2 (no external URLs or WebP)', () => {
    const assetsDir = path.join(ROOT_DIR, 'assets')
    const demoSvgs = fs
      .readdirSync(assetsDir)
      .filter(name => name.startsWith('demo-') && name.endsWith('.svg'))

    expect(demoSvgs).toContain('demo-media-light.svg')
    expect(demoSvgs).toContain('demo-media-dark.svg')
    expect(demoSvgs).toContain('demo-web-wide-light.svg')
    expect(demoSvgs).toContain('demo-web-wide-dark.svg')

    for (const file of demoSvgs) {
      const content = fs.readFileSync(path.join(assetsDir, file), 'utf8')
      expect(content, `${file} must not embed external <image href="https://...">`).not.toMatch(
        /<image[^>]+href="https?:\/\//i
      )
      expect(content, `${file} must not contain image/webp`).not.toMatch(/data:image\/webp/i)
      expect(content, `${file} must not use font-weight="500"`).not.toContain('font-weight="500"')
    }
  })
})
