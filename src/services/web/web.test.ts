import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { XMLValidator } from 'fast-xml-parser'
import { describe, expect, it } from 'vitest'
import { parseActionConfig } from '@/action/config'
import { runCardGeneration } from '@/action/runner'
import {
  renderWebProjectCard,
  WEB_CARD_COMPACT_HEIGHT,
  WEB_CARD_HEIGHT,
  WEB_CARD_WIDTH,
  WEB_WIDE_COMPACT_HEIGHT,
  WEB_WIDE_HEIGHT,
  WEB_WIDE_WIDTH,
} from '@/card/renderWebProjectCard'
import {
  generateReadmePictureSnippet,
  generateSideBySideSnippet,
  generateWorkflowYaml,
} from '@/playground/snippets'
import { fetchWebProjects, parseOpenGraphFromHtml } from './fetcher'
import { parseWebProjectItems, parseWebProjectsInput } from './schema'

// Valid 1x1 PNG bytes (magic bytes + minimal IHDR/IDAT/IEND)
const TINY_PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
])

// WebP RIFF header bytes (must be rejected by Guardrail #2)
const FAKE_WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
])

describe('Web Project OG Schema & Parser', () => {
  it('parses URLs with optional overrides, deduplicates, and enforces max 4 projects', () => {
    const raw = [
      'https://canvas.studio',
      'https://pulse.dev :: Pulse Analytics :: Privacy-first metrics :: https://pulse.dev/og.png',
      'https://canvas.studio/', // duplicate
      'https://three.dev',
      'https://four.dev',
      'https://five.dev', // exceeds max 4
    ].join('\n')

    const parsed = parseWebProjectItems(raw)
    expect(parsed).toHaveLength(4)
    expect(parsed[0]).toEqual({
      url: 'https://canvas.studio',
      title: undefined,
      description: undefined,
      image: undefined,
    })
    expect(parsed[1]).toEqual({
      url: 'https://pulse.dev',
      title: 'Pulse Analytics',
      description: 'Privacy-first metrics',
      image: 'https://pulse.dev/og.png',
    })
  })

  it('rejects private/loopback URLs and invalid layouts', () => {
    expect(() => parseWebProjectItems('http://localhost:3000')).toThrow()
    expect(() => parseWebProjectItems('https://127.0.0.1/secret')).toThrow()
    expect(() => parseWebProjectItems('https://192.168.1.1')).toThrow()
    expect(() =>
      parseWebProjectsInput({ webProjects: 'https://example.com', webLayout: 'grid' })
    ).toThrow()
  })

  it('parses Open Graph, Twitter Card, apple-touch-icon, and decodes HTML entities', () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <title>Fallback &amp; Title</title>
          <meta property="og:title" content="Canvas &amp; Co &mdash; Spatial Design" />
          <meta name="twitter:description" content="It&#39;s fast &lt;zero-latency&gt; prototyping." />
          <meta property="og:site_name" content="Canvas" />
          <meta property="og:image" content="/assets/og-card.png" />
          <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
          <link rel="icon" type="image/webp" href="/ignored.webp" />
        </head>
      </html>
    `
    const meta = parseOpenGraphFromHtml(html, 'https://canvas.studio/product')
    expect(meta.title).toBe('Canvas & Co — Spatial Design')
    expect(meta.description).toBe("It's fast <zero-latency> prototyping.")
    expect(meta.siteName).toBe('Canvas')
    expect(meta.ogImageUrl).toBe('https://canvas.studio/assets/og-card.png')
    expect(meta.faviconUrls[0]).toBe('https://canvas.studio/apple-touch-icon.png')
    expect(meta.faviconUrls.some(u => u.includes('.webp'))).toBe(false)
  })
})

describe('Web Project OG Fetcher & Renderer', () => {
  it('fetches OG HTML, base64-inlines PNG images, rejects WebP, and renders valid SVGs', async () => {
    const mockFetch: typeof fetch = async input => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url === 'https://canvas.studio') {
        return new Response(
          `<html><head>
            <meta property="og:title" content="Canvas Studio &amp; Tools" />
            <meta property="og:description" content="Build fast web apps &amp; prototypes." />
            <meta property="og:image" content="https://canvas.studio/og.png" />
            <link rel="apple-touch-icon" href="https://canvas.studio/icon.png" />
          </head></html>`,
          { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }
        )
      }
      if (url === 'https://canvas.studio/og.png' || url === 'https://canvas.studio/icon.png') {
        return new Response(TINY_PNG_BYTES, {
          status: 200,
          headers: { 'content-type': 'image/png' },
        })
      }
      if (url === 'https://webp-site.dev') {
        return new Response(
          `<html><head>
            <meta property="og:title" content="WebP Only Site" />
            <meta property="og:image" content="https://webp-site.dev/og.webp" />
          </head></html>`,
          { status: 200, headers: { 'content-type': 'text/html' } }
        )
      }
      if (url === 'https://webp-site.dev/og.webp') {
        return new Response(FAKE_WEBP_BYTES, {
          status: 200,
          headers: { 'content-type': 'image/webp' },
        })
      }
      return new Response('Not Found', { status: 404 })
    }

    const projects = await fetchWebProjects(
      [{ url: 'https://canvas.studio' }, { url: 'https://webp-site.dev' }],
      { fetchImpl: mockFetch, layout: 'card' }
    )

    expect(projects[0]?.title).toBe('Canvas Studio & Tools')
    expect(projects[0]?.ogImageDataUri).toMatch(/^data:image\/png;base64,/)
    expect(projects[0]?.faviconDataUri).toMatch(/^data:image\/png;base64,/)
    expect(projects[1]?.ogImageDataUri).toBeUndefined()

    const cardSvg = renderWebProjectCard(projects[0]!, { theme: 'auto', allowExternalIcons: false })
    expect(XMLValidator.validate(cardSvg)).toBe(true)
    expect(cardSvg).toContain(`width="${WEB_CARD_WIDTH}" height="${WEB_CARD_HEIGHT}"`)
    expect(cardSvg).toContain('Canvas Studio &amp; Tools')
    expect(cardSvg).toContain('data:image/png;base64,')
    expect(cardSvg).not.toContain('href="https://')
    expect(cardSvg).not.toContain('font-weight="500"')

    const wideFullSvg = renderWebProjectCard(
      { ...projects[0]!, layout: 'wide' },
      { theme: 'apple-light', allowExternalIcons: false }
    )
    expect(XMLValidator.validate(wideFullSvg)).toBe(true)
    expect(wideFullSvg).toContain(`width="${WEB_WIDE_WIDTH}" height="${WEB_WIDE_HEIGHT}"`)

    const wideCompactSvg = renderWebProjectCard(
      { ...projects[1]!, layout: 'wide' },
      { theme: 'apple-dark', allowExternalIcons: false }
    )
    expect(XMLValidator.validate(wideCompactSvg)).toBe(true)
    expect(wideCompactSvg).toContain(
      `width="${WEB_WIDE_WIDTH}" height="${WEB_WIDE_COMPACT_HEIGHT}"`
    )
    expect(wideCompactSvg).toContain('webp-site.dev')
    expect(wideCompactSvg).not.toContain('href="https://')
    expect(wideCompactSvg).not.toContain('font-weight="500"')

    const cardCompactSvg = renderWebProjectCard(
      { ...projects[1]!, layout: 'card' },
      { theme: 'apple-light', allowExternalIcons: false }
    )
    expect(XMLValidator.validate(cardCompactSvg)).toBe(true)
    expect(cardCompactSvg).toContain(
      `width="${WEB_CARD_WIDTH}" height="${WEB_CARD_COMPACT_HEIGHT}"`
    )
  })

  it('generates individual web-1/web-2 SVGs in runner and clickable README snippets', async () => {
    const tmpDir = mkdtempSync(path.join(tmpdir(), 'web-og-test-'))
    try {
      const mockFetch: typeof fetch = async () =>
        new Response('<html><head><title>Live Web App</title></head></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        })

      const config = parseActionConfig(
        {
          INPUT_WEB_PROJECTS: 'https://one.dev :: One App\nhttps://two.dev :: Two App',
          INPUT_WEB_LAYOUT: 'card',
          INPUT_THEMES: 'apple-light,github-dark',
          INPUT_OUTPUT_DIR: tmpDir,
          INPUT_TARGET_BRANCH: '',
        },
        { allowOutsideCwd: true }
      )

      const result = await runCardGeneration(config, {
        fetchImpl: mockFetch,
        logger: { info: () => undefined, warn: () => undefined, error: () => undefined },
      })

      expect(result.generatedCards).toContain('web')
      const filenames = result.assets.map(a => a.filename).sort()
      expect(filenames).toEqual([
        'web-1-apple-light.svg',
        'web-1-github-dark.svg',
        'web-2-apple-light.svg',
        'web-2-github-dark.svg',
      ])

      const yaml = generateWorkflowYaml({
        githubUsername: 'octocat',
        includeStoreCards: false,
        includeWebProjects: true,
        webProjects: 'https://one.dev :: One App\nhttps://two.dev :: Two App',
        webLayout: 'wide',
        apps: [],
        countries: ['us'],
        themes: ['auto'],
        hide: [],
        targetBranch: 'appstore-stats',
      })
      expect(yaml).toContain('web_projects: |')
      expect(yaml).toContain("web_layout: 'wide'")

      const pictureSnippet = generateReadmePictureSnippet({
        githubUsername: 'octocat',
        includeStoreCards: false,
        includeWebProjects: true,
        webProjects: 'https://one.dev :: One App\nhttps://two.dev :: Two App',
        webLayout: 'card',
        apps: [],
        countries: ['us'],
        themes: ['apple-light', 'github-dark'],
        hide: [],
        targetBranch: 'appstore-stats',
      })
      expect(pictureSnippet).toContain('href="https://one.dev"')
      expect(pictureSnippet).toContain('web-1-apple-light.svg')
      expect(pictureSnippet).toContain('href="https://two.dev"')
      expect(pictureSnippet).toContain('web-2-github-dark.svg')
      expect(pictureSnippet).toContain('width="430"')

      const wideSnippet = generateSideBySideSnippet(
        {
          githubUsername: 'octocat',
          includeStoreCards: false,
          includeWebProjects: true,
          webProjects: 'https://one.dev :: One App',
          webLayout: 'wide',
          apps: [],
          countries: ['us'],
          themes: ['auto'],
          hide: [],
          targetBranch: 'appstore-stats',
        },
        'auto'
      )
      expect(wideSnippet).toContain('href="https://one.dev"')
      expect(wideSnippet).toContain('width="868"')
      expect(wideSnippet).toContain('web-1-auto.svg')
    } finally {
      rmSync(tmpDir, { recursive: true, force: true })
    }
  })
})
