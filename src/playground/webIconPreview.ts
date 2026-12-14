import { useEffect, useMemo, useState } from 'react'
import { isPublicHttpsUrl } from '@/services/web/schema'

/**
 * Zero-server browser favicon probe for Web Project OG preview cards.
 * Uses `new Image()` (no CORS required) to verify whether `https://<origin>/apple-touch-icon.png`
 * exists before passing it to the SVG preview — preventing broken icons while keeping real site logos.
 */
const PLACEHOLDER_PREVIEW_HOSTS = new Set(['canvas.studio', 'pulse.metrics.dev'])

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
      const candidate = `${origin}/apple-touch-icon.png`
      const img = new Image()
      img.referrerPolicy = 'no-referrer'
      img.onload = () => {
        if (cancelled) return
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          setLoadedIcons(prev =>
            prev[origin] === candidate ? prev : { ...prev, [origin]: candidate }
          )
        }
      }
      img.src = candidate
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
