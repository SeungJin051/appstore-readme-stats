import {
  aggregateStorefrontResults,
  buildItunesLookupUrls,
  type AggregatedApp,
  type PortfolioSummary,
  type StorefrontPayload,
} from '@/services/itunes/aggregator'
import {
  detectSupportedImageMime,
  MAX_ICON_BYTES,
  normalizeArtworkUrlForSafari,
  upgradeAppleArtworkUrl,
} from '@/services/itunes/iconFetcher'
import { MAX_DOCK_ICONS } from '@/shared/constants'

interface JsonpResponse {
  resultCount?: number
  results?: unknown[]
}

let jsonpCounter = 0

/**
 * Loads an iTunes Lookup API endpoint from a static browser page via JSONP (bypasses CORS with zero backend).
 */
function fetchItunesJsonp(url: string, timeoutMs = 6000): Promise<unknown[]> {
  return new Promise((resolve, reject) => {
    const callbackName = `__appstoreStatsJsonp_${Date.now()}_${++jsonpCounter}`
    const globalObj = window as unknown as Record<string, unknown>
    const script = document.createElement('script')
    let settled = false

    const cleanupNow = () => {
      window.clearTimeout(timer)
      delete globalObj[callbackName]
      script.remove()
    }

    const timer = window.setTimeout(() => {
      if (settled) return
      settled = true
      script.remove()
      // Replace with a self-cleaning no-op so a late JSONP response never throws ReferenceError
      globalObj[callbackName] = () => {
        delete globalObj[callbackName]
      }
      window.setTimeout(() => {
        delete globalObj[callbackName]
      }, 30_000)
      reject(new Error('App Store lookup timed out'))
    }, timeoutMs)

    globalObj[callbackName] = (payload: JsonpResponse) => {
      if (settled) return
      settled = true
      cleanupNow()
      if (payload && Array.isArray(payload.results)) {
        resolve(payload.results)
      } else {
        resolve([])
      }
    }

    script.onerror = () => {
      if (settled) return
      settled = true
      cleanupNow()
      reject(new Error('Could not reach iTunes Lookup API from browser'))
    }

    const separator = url.includes('?') ? '&' : '?'
    script.src = `${url}${separator}callback=${encodeURIComponent(callbackName)}`
    script.async = true
    document.head.appendChild(script)
  })
}

export async function lookupPortfolioInBrowser(params: {
  artistId?: string
  apps: string[]
  countries: string[]
}): Promise<PortfolioSummary> {
  const countries = params.countries.length > 0 ? params.countries : ['us']
  const settledCountries = await Promise.allSettled(
    countries.map(async country => {
      const urls = buildItunesLookupUrls({ artistId: params.artistId, apps: params.apps }, country)
      const batchResults = await Promise.allSettled(urls.map(url => fetchItunesJsonp(url)))
      const fulfilled = batchResults.filter(
        (res): res is PromiseFulfilledResult<unknown[]> => res.status === 'fulfilled'
      )
      if (fulfilled.length === 0) {
        const firstError = batchResults.find(
          (res): res is PromiseRejectedResult => res.status === 'rejected'
        )
        throw firstError?.reason ?? new Error(`Lookup failed for ${country.toUpperCase()}`)
      }
      return {
        country,
        results: fulfilled.flatMap(res => res.value),
      } satisfies StorefrontPayload
    })
  )

  const payloads = settledCountries
    .filter((res): res is PromiseFulfilledResult<StorefrontPayload> => res.status === 'fulfilled')
    .map(res => res.value)

  if (payloads.length === 0) {
    const firstError = settledCountries.find(
      (res): res is PromiseRejectedResult => res.status === 'rejected'
    )
    throw firstError?.reason instanceof Error
      ? firstError.reason
      : new Error('App Store lookup failed')
  }

  return aggregateStorefrontResults(payloads, {
    preferredAppOrder: params.artistId ? undefined : params.apps,
  })
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...chunk)
  }
  return btoa(binary)
}

async function fetchIconInBrowserAsDataUri(url: string): Promise<string | undefined> {
  if (!url || !/^https:\/\//i.test(url)) return undefined
  const safeUrl = normalizeArtworkUrlForSafari(url)
  const retinaUrl = upgradeAppleArtworkUrl(safeUrl)
  const candidates = retinaUrl !== safeUrl ? [retinaUrl, safeUrl] : [safeUrl]

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate, { mode: 'cors' })
      if (!response.ok) continue
      const headerType = response.headers.get('content-type')
      if (headerType?.toLowerCase().includes('webp')) continue
      const buffer = await response.arrayBuffer()
      if (buffer.byteLength === 0 || buffer.byteLength > MAX_ICON_BYTES) continue
      const bytes = new Uint8Array(buffer)
      const mime = detectSupportedImageMime(bytes, headerType)
      if (!mime) continue
      return `data:${mime};base64,${bytesToBase64(bytes)}`
    } catch {
      continue
    }
  }
  return undefined
}

/**
 * Inlines top 6 app icons into Base64 PNG/JPEG Data URIs client-side (zero server)
 * so downloaded SVGs work inside GitHub Camo & Safari without external image requests.
 */
export async function inlineIconsInBrowser(apps: AggregatedApp[]): Promise<AggregatedApp[]> {
  const targets = apps.slice(0, MAX_DOCK_ICONS)
  const settled = await Promise.allSettled(
    targets.map(app =>
      app.iconDataUri
        ? Promise.resolve(app.iconDataUri)
        : fetchIconInBrowserAsDataUri(app.artworkUrl100)
    )
  )

  return apps.map((app, index) => {
    if (index >= targets.length) return app
    const res = settled[index]
    const iconDataUri = res?.status === 'fulfilled' ? res.value : undefined
    return {
      ...app,
      iconDataUri,
    }
  })
}
