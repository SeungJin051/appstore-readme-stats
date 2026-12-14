import { useEffect, useMemo, useRef, useState } from 'react'
import { isPublicHttpsUrl, type WebProjectInputItem } from '@/services/web/schema'

const PLACEHOLDER_PREVIEW_HOSTS = new Set(['canvas.studio', 'pulse.metrics.dev'])
const PREVIEW_FETCH_TIMEOUT_MS = 5500

export interface LiveWebPreviewMeta {
  status: 'loading' | 'loaded' | 'fallback'
  title?: string
  description?: string
  siteName?: string
  ogImageUrl?: string
  faviconUrl?: string
}

/**
 * Normalizes a user-pasted website URL into a valid public `https://` URL.
 * Automatically prepends `https://` when omitted (e.g. `linear.app` -> `https://linear.app`).
 */
export function normalizeWebProjectUrl(raw: string): string | null {
  const trimmed = raw
    .trim()
    .replace(/^<(.+)>$/, '$1')
    .trim()
  if (!trimmed) return null
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  const httpsUrl = withScheme.replace(/^http:\/\//i, 'https://')
  return isPublicHttpsUrl(httpsUrl) ? httpsUrl : null
}

/**
 * Serializes structured WebProjectInputItem[] into the Action's `web_projects` format.
 * Emits clean URL-only lines when no manual overrides are set (no `::` noise in YAML).
 */
export function serializeWebProjectItems(items: WebProjectInputItem[]): string {
  return items
    .map(item => {
      const url = item.url.trim()
      const title = item.title?.trim() ?? ''
      const desc = item.description?.trim() ?? ''
      const image = item.image?.trim() ?? ''
      if (image) return `${url} :: ${title} :: ${desc} :: ${image}`
      if (desc) return `${url} :: ${title} :: ${desc}`
      if (title) return `${url} :: ${title}`
      return url
    })
    .filter(Boolean)
    .join('\n')
}

export function parseGitHubRepoUrl(url: string): { owner: string; repo: string } | null {
  try {
    const parsed = new URL(url)
    if (parsed.hostname.toLowerCase() !== 'github.com') return null
    const segments = parsed.pathname.split('/').filter(Boolean)
    if (segments.length !== 2) return null
    const owner = segments[0]!
    const repo = segments[1]!.replace(/\.git$/i, '')
    if (!/^[a-zA-Z0-9-]+$/.test(owner) || !/^[a-zA-Z0-9._-]+$/.test(repo)) return null
    return { owner, repo }
  } catch {
    return null
  }
}

function isSafeNonWebpHttps(url?: unknown): url is string {
  if (typeof url !== 'string') return false
  return isPublicHttpsUrl(url) && !/\.webp(\?.*)?$/i.test(url)
}

/**
 * Fetches live Open Graph preview metadata directly from the browser (zero hosted backend):
 * 1. GitHub repo URLs -> official CORS-enabled GitHub REST API + opengraph.githubassets.com
 * 2. General websites -> public CORS-enabled Microlink metadata endpoint (fallback if blocked/rate-limited)
 * Note: GitHub Action itself scrapes target URLs directly on run with zero third-party dependency.
 */
export async function fetchLiveWebPreviewMeta(
  url: string,
  fetchImpl: typeof fetch = fetch
): Promise<LiveWebPreviewMeta> {
  const ghRepo = parseGitHubRepoUrl(url)
  if (ghRepo) {
    try {
      const res = await fetchImpl(
        `https://api.github.com/repos/${encodeURIComponent(ghRepo.owner)}/${encodeURIComponent(ghRepo.repo)}`,
        {
          headers: { Accept: 'application/vnd.github+json' },
          signal: AbortSignal.timeout(PREVIEW_FETCH_TIMEOUT_MS),
        }
      )
      if (res.ok) {
        const json = (await res.json()) as {
          full_name?: string
          description?: string | null
        }
        return {
          status: 'loaded',
          title: json.full_name || `${ghRepo.owner}/${ghRepo.repo}`,
          description: json.description || undefined,
          siteName: 'GitHub',
          ogImageUrl: `https://opengraph.githubassets.com/1/${encodeURIComponent(ghRepo.owner)}/${encodeURIComponent(ghRepo.repo)}`,
          faviconUrl: 'https://github.com/fluidicon.png',
        }
      }
    } catch {
      // Fall through to generic fallback
    }
  }

  try {
    const endpoint = `https://api.microlink.io/?url=${encodeURIComponent(url)}`
    const res = await fetchImpl(endpoint, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(PREVIEW_FETCH_TIMEOUT_MS),
    })
    if (res.ok) {
      const json = (await res.json()) as {
        status?: string
        data?: {
          title?: string
          description?: string
          publisher?: string
          image?: { url?: string } | null
          logo?: { url?: string } | null
        }
      }
      if (json.status === 'success' && json.data) {
        const { title, description, publisher, image, logo } = json.data
        const ogImageUrl = isSafeNonWebpHttps(image?.url) ? image.url : undefined
        const faviconUrl = isSafeNonWebpHttps(logo?.url) ? logo.url : undefined
        if (title || description || ogImageUrl || faviconUrl) {
          return {
            status: 'loaded',
            title: title?.trim() || undefined,
            description: description?.trim() || undefined,
            siteName: publisher?.trim() || undefined,
            ogImageUrl,
            faviconUrl,
          }
        }
      }
    }
  } catch {
    // Silent fallback when offline or rate-limited
  }

  return { status: 'fallback' }
}

/**
 * Zero-server browser favicon probe for Web Project OG preview cards.
 * Uses `new Image()` (no CORS required) to verify whether `https://<origin>/apple-touch-icon.png`
 * exists before passing it to the SVG preview — preventing broken icons while keeping real site logos.
 */
export function useWebFaviconPreview(urls: string[]): Record<string, string> {
  const [loadedIcons, setLoadedIcons] = useState<Record<string, string>>({})

  const uniqueOrigins = useMemo(() => {
    const origins: string[] = []
    const seen = new Set<string>()
    for (const raw of urls) {
      if (!isPublicHttpsUrl(raw)) continue
      try {
        const parsed = new URL(raw)
        if (PLACEHOLDER_PREVIEW_HOSTS.has(parsed.hostname.toLowerCase())) continue
        const origin = parsed.origin
        if (!seen.has(origin)) {
          seen.add(origin)
          origins.push(origin)
        }
      } catch {
        // ignore invalid URL
      }
    }
    return origins
  }, [urls])

  const originsKey = uniqueOrigins.join('|')

  useEffect(() => {
    if (!originsKey) return
    let cancelled = false
    const cleanups: Array<() => void> = []

    for (const origin of originsKey.split('|')) {
      let hostname: string
      try {
        hostname = new URL(origin).hostname
      } catch {
        continue
      }
      const primary = `${origin}/apple-touch-icon.png`
      const googleFallback = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`

      const img = new Image()
      img.referrerPolicy = 'no-referrer'
      let triedFallback = false

      img.onload = () => {
        if (cancelled) return
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          const loadedSrc = triedFallback ? googleFallback : primary
          setLoadedIcons(prev =>
            prev[origin] === loadedSrc ? prev : { ...prev, [origin]: loadedSrc }
          )
        }
      }
      img.onerror = () => {
        if (cancelled || triedFallback) return
        triedFallback = true
        img.src = googleFallback
      }
      img.src = primary
      cleanups.push(() => {
        img.onload = null
        img.onerror = null
      })
    }

    return () => {
      cancelled = true
      for (const cleanup of cleanups) cleanup()
    }
  }, [originsKey])

  return loadedIcons
}

/**
 * React hook that automatically fetches live OG metadata (title, description, og:image, favicon)
 * for added Web Project URLs in the static Playground without any hosted backend.
 */
export function useWebPreviewMetadata(urls: string[]): Record<string, LiveWebPreviewMeta> {
  const [metaMap, setMetaMap] = useState<Record<string, LiveWebPreviewMeta>>({})
  const requestedUrlsRef = useRef<Set<string>>(new Set())
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const fetchableUrls = useMemo(() => {
    const unique: string[] = []
    const seen = new Set<string>()
    for (const raw of urls) {
      if (!isPublicHttpsUrl(raw)) continue
      try {
        const host = new URL(raw).hostname.toLowerCase()
        if (PLACEHOLDER_PREVIEW_HOSTS.has(host)) continue
        if (!seen.has(raw)) {
          seen.add(raw)
          unique.push(raw)
        }
      } catch {
        // ignore invalid URL
      }
    }
    return unique
  }, [urls])

  const urlsKey = fetchableUrls.join('\n')

  useEffect(() => {
    if (!urlsKey) return
    const newlyAdded = urlsKey.split('\n').filter(u => !requestedUrlsRef.current.has(u))
    if (newlyAdded.length === 0) return

    for (const targetUrl of newlyAdded) {
      requestedUrlsRef.current.add(targetUrl)
      setMetaMap(prev => ({ ...prev, [targetUrl]: { status: 'loading' } }))
      fetchLiveWebPreviewMeta(targetUrl).then(meta => {
        if (!mountedRef.current) return
        setMetaMap(prev => ({ ...prev, [targetUrl]: meta }))
      })
    }
  }, [urlsKey])

  return metaMap
}
