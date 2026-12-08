import { MAX_APPS_INPUT, MAX_COUNTRIES } from './constants'

export interface ParsedAppStoreInput {
  artistId?: string
  artistCountry?: string
  apps: string[]
  appCountries: Record<string, string>
  countries: string[]
  unrecognized: string[]
}

export interface ParseAppStoreOptions {
  maxApps?: number
}

const APP_STORE_URL_REGEX =
  /^(?:https?:\/\/)?(?:geo\.)?(?:apps|itunes)\.apple\.com\/(?:([a-z]{2})\/)?(app|developer|artist)\/(?:[^/?#]+\/)?id([1-9]\d{4,14})(?:[/?#].*)?$/i

const RAW_ID_REGEX = /^(?:id)?([1-9]\d{4,14})$/i

function pushUnique(list: string[], value: string, limit: number): void {
  if (!list.includes(value) && list.length < limit) {
    list.push(value)
  }
}

function stripSurroundingPunctuation(token: string): string {
  return token.replace(/^[("'<>[\]]+|[.,;:!?)"'<>[\]]+$/g, '')
}

/**
 * Parses one or more pasted App Store URLs (app pages, developer/artist pages, or raw numeric IDs)
 * and extracts normalized artistId, trackId list, per-app storefront map, and storefront country codes.
 */
export function parseAppStoreInput(
  rawText: string,
  options: ParseAppStoreOptions = {}
): ParsedAppStoreInput {
  const maxApps = options.maxApps ?? MAX_APPS_INPUT
  const tokens = rawText
    .split(/[\n,\s]+/)
    .map(t => stripSurroundingPunctuation(t.trim()))
    .filter(Boolean)

  let artistId: string | undefined
  let artistCountry: string | undefined
  const apps: string[] = []
  const appCountries: Record<string, string> = {}
  const countries: string[] = []
  const unrecognized: string[] = []

  for (const token of tokens) {
    const urlMatch = APP_STORE_URL_REGEX.exec(token)
    if (urlMatch) {
      const country = urlMatch[1]?.toLowerCase()
      const kind = urlMatch[2]?.toLowerCase()
      const id = urlMatch[3]

      if (country) {
        pushUnique(countries, country, MAX_COUNTRIES)
      }
      if (id) {
        if (kind === 'developer' || kind === 'artist') {
          if (!artistId) {
            artistId = id
            if (country) {
              artistCountry = country
            }
          } else if (artistId === id && !artistCountry && country) {
            artistCountry = country
          }
        } else {
          pushUnique(apps, id, maxApps)
          if (country && apps.includes(id) && !appCountries[id]) {
            appCountries[id] = country
          }
        }
      }
      continue
    }

    const rawIdMatch = RAW_ID_REGEX.exec(token)
    if (rawIdMatch?.[1]) {
      pushUnique(apps, rawIdMatch[1], maxApps)
      continue
    }

    unrecognized.push(token)
  }

  return {
    artistId,
    artistCountry,
    apps,
    appCountries,
    countries,
    unrecognized,
  }
}
