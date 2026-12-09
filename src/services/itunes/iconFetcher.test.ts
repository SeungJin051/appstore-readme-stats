import { describe, expect, it, vi } from 'vitest'
import {
  detectSupportedImageMime,
  fetchIconAsDataUri,
  inlineTopAppIcons,
  normalizeArtworkUrlForSafari,
  upgradeAppleArtworkUrl,
  upgradeGoogleArtworkUrl,
} from './iconFetcher'
import type { AggregatedApp } from './aggregator'

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01])
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
])

function makeApp(
  trackId: number,
  url = `https://cdn.example.com/icon-${trackId}.png`
): AggregatedApp {
  return {
    trackId,
    trackName: `App ${trackId}`,
    artistName: 'Dev',
    primaryGenreName: 'Productivity',
    artworkUrl100: url,
    version: '1.0.0',
    weightedRating: 4.8,
    totalRatings: 100 - trackId,
    platforms: ['iPhone'],
    countriesFound: ['kr'],
  }
}

describe('iconFetcher (Safari-safe Base64 inlining)', () => {
  it('detects PNG and JPEG magic bytes while strictly blocking WebP', () => {
    expect(detectSupportedImageMime(PNG_BYTES, 'image/png')).toBe('image/png')
    expect(detectSupportedImageMime(JPEG_BYTES, 'image/jpeg')).toBe('image/jpeg')
    // Even if a CDN mislabels WebP as image/png, magic bytes block it
    expect(detectSupportedImageMime(WEBP_BYTES, 'image/png')).toBeNull()
    expect(detectSupportedImageMime(WEBP_BYTES, 'image/webp')).toBeNull()
  })

  it('normalizes .webp artwork URLs to .png and sends PNG/JPEG Accept header', async () => {
    expect(normalizeArtworkUrlForSafari('https://is1-ssl.mzstatic.com/100x100bb.webp')).toBe(
      'https://is1-ssl.mzstatic.com/100x100bb.png'
    )

    let receivedUrl = ''
    let receivedAccept = ''
    const mockFetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      receivedUrl = String(input)
      receivedAccept = new Headers(init?.headers).get('accept') ?? ''
      return new Response(PNG_BYTES, {
        status: 200,
        headers: { 'content-type': 'image/png' },
      })
    })

    const uri = await fetchIconAsDataUri('https://is1-ssl.mzstatic.com/100x100bb.webp', {
      fetchImpl: mockFetch as typeof fetch,
    })

    expect(receivedUrl).toBe('https://is1-ssl.mzstatic.com/100x100bb.png')
    expect(receivedAccept).toBe('image/png,image/jpeg,*/*;q=0.1')
    expect(uri).toMatch(/^data:image\/png;base64,/)
  })

  it('rejects WebP responses gracefully by returning undefined', async () => {
    const mockFetch = vi.fn(
      async () =>
        new Response(WEBP_BYTES, {
          status: 200,
          headers: { 'content-type': 'image/webp' },
        })
    )

    const uri = await fetchIconAsDataUri('https://cdn.example.com/icon.png', {
      fetchImpl: mockFetch as typeof fetch,
    })
    expect(uri).toBeUndefined()
  })

  it('fetches at most 6 icons and isolates individual failures via Promise.allSettled', async () => {
    const apps = Array.from({ length: 9 }, (_, i) => makeApp(i + 1))

    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      if (url.includes('icon-2')) {
        throw new Error('Timeout')
      }
      if (url.includes('icon-3')) {
        return new Response('Server error', { status: 500 })
      }
      return new Response(JPEG_BYTES, {
        status: 200,
        headers: { 'content-type': 'image/jpeg' },
      })
    })

    const enriched = await inlineTopAppIcons(apps, { fetchImpl: mockFetch as typeof fetch })

    expect(mockFetch).toHaveBeenCalledTimes(6)
    expect(enriched[0]?.iconDataUri).toMatch(/^data:image\/jpeg;base64,/)
    expect(enriched[1]?.iconDataUri).toBeUndefined()
    expect(enriched[2]?.iconDataUri).toBeUndefined()
    expect(enriched[3]?.iconDataUri).toMatch(/^data:image\/jpeg;base64,/)
    expect(enriched[5]?.iconDataUri).toMatch(/^data:image\/jpeg;base64,/)
    // Apps beyond top 6 are never fetched
    expect(enriched[6]?.iconDataUri).toBeUndefined()
    expect(enriched[8]?.iconDataUri).toBeUndefined()
  })

  it('upgrades Apple mzstatic 100x100 thumb URLs to 200x200 and falls back cleanly on 404', async () => {
    const thumbUrl =
      'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/aa/bb/icon.png/100x100bb.jpg'
    const upgradedUrl =
      'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/aa/bb/icon.png/200x200bb.jpg'

    expect(upgradeAppleArtworkUrl(thumbUrl)).toBe(upgradedUrl)

    const requested: string[] = []
    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      requested.push(url)
      if (url.includes('200x200bb')) {
        return new Response('Not found', { status: 404 })
      }
      return new Response(JPEG_BYTES, {
        status: 200,
        headers: { 'content-type': 'image/jpeg' },
      })
    })

    const uri = await fetchIconAsDataUri(thumbUrl, { fetchImpl: mockFetch as typeof fetch })
    expect(requested).toEqual([upgradedUrl, thumbUrl])
    expect(uri).toMatch(/^data:image\/jpeg;base64,/)
  })

  it('rejects spoofed HTML, truncated 4-byte PNG, http: URLs, >256 KiB payloads, and avoids upgrading non-mzstatic hosts', async () => {
    const htmlBytes = new TextEncoder().encode('<html><body>not an image</body></html>')
    expect(detectSupportedImageMime(htmlBytes, 'image/png')).toBeNull()

    const fakeShortPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00, 0x00, 0x00, 0x00])
    expect(detectSupportedImageMime(fakeShortPng, 'image/png')).toBeNull()

    // Non-mzstatic URL should never be rewritten even if it contains mzstatic in query/path
    const fakeHostUrl = 'https://evil.example/mzstatic.com/100x100bb.jpg'
    expect(upgradeAppleArtworkUrl(fakeHostUrl)).toBe(fakeHostUrl)

    const mockFetch = vi.fn(async () => new Response(PNG_BYTES, { status: 200 }))
    expect(
      await fetchIconAsDataUri('http://is1-ssl.mzstatic.com/100x100bb.png', {
        fetchImpl: mockFetch as typeof fetch,
      })
    ).toBeUndefined()
    expect(mockFetch).not.toHaveBeenCalled()

    const oversized = new Uint8Array(260 * 1024)
    oversized.set(PNG_BYTES, 0)
    const oversizedFetch = vi.fn(
      async () => new Response(oversized, { status: 200, headers: { 'content-type': 'image/png' } })
    )
    expect(
      await fetchIconAsDataUri('https://is1-ssl.mzstatic.com/large.png', {
        fetchImpl: oversizedFetch as typeof fetch,
      })
    ).toBeUndefined()
  })

  it('upgrades Google Play googleusercontent URLs to =s200-rp (PNG) and falls back to =s200-rj (JPEG)', async () => {
    const bareGoogleUrl = 'https://play-lh.googleusercontent.com/abc123IconToken'
    const webpGoogleUrl = 'https://play-lh.googleusercontent.com/abc123IconToken=w240-h480-rw'

    expect(upgradeGoogleArtworkUrl(bareGoogleUrl, 'png')).toBe(`${bareGoogleUrl}=s200-rp`)
    expect(upgradeGoogleArtworkUrl(webpGoogleUrl, 'png')).toBe(`${bareGoogleUrl}=s200-rp`)
    expect(upgradeGoogleArtworkUrl(webpGoogleUrl, 'jpeg')).toBe(`${bareGoogleUrl}=s200-rj`)
    // Non-Google URL must never be rewritten
    expect(upgradeGoogleArtworkUrl('https://evil.example/play-lh.googleusercontent.com/x')).toBe(
      'https://evil.example/play-lh.googleusercontent.com/x'
    )

    const requested: string[] = []
    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      requested.push(url)
      if (url.endsWith('=s200-rp')) {
        return new Response(WEBP_BYTES, { status: 200, headers: { 'content-type': 'image/webp' } })
      }
      return new Response(JPEG_BYTES, { status: 200, headers: { 'content-type': 'image/jpeg' } })
    })

    const uri = await fetchIconAsDataUri(webpGoogleUrl, { fetchImpl: mockFetch as typeof fetch })
    expect(requested).toEqual([`${bareGoogleUrl}=s200-rp`, `${bareGoogleUrl}=s200-rj`])
    expect(uri).toMatch(/^data:image\/jpeg;base64,/)
  })
})
