import {
  aggregateStorefrontResults,
  buildItunesLookupUrls,
  type PortfolioSummary,
  type StorefrontPayload,
} from '@/services/itunes/aggregator'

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

    const cleanup = () => {
      window.clearTimeout(timer)
      delete globalObj[callbackName]
      script.remove()
    }

    const timer = window.setTimeout(() => {
      cleanup()
      reject(new Error('App Store lookup timed out'))
    }, timeoutMs)

    globalObj[callbackName] = (payload: JsonpResponse) => {
      cleanup()
      if (payload && Array.isArray(payload.results)) {
        resolve(payload.results)
      } else {
        resolve([])
      }
    }

    script.onerror = () => {
      cleanup()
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
  const payloads: StorefrontPayload[] = await Promise.all(
    countries.map(async country => {
      const urls = buildItunesLookupUrls({ artistId: params.artistId, apps: params.apps }, country)
      const batches = await Promise.all(urls.map(url => fetchItunesJsonp(url)))
      return {
        country,
        results: batches.flat(),
      }
    })
  )

  return aggregateStorefrontResults(payloads, {
    preferredAppOrder: params.artistId ? undefined : params.apps,
  })
}
