import { MAX_APPS_INPUT, MAX_COUNTRIES } from '@/services/itunes/schema'

export interface ParsedAppStoreInput {
  artistId?: string
  apps: string[]
  countries: string[]
  unrecognized: string[]
}

const APP_STORE_URL_REGEX =
  /^(?:https?:\/\/)?(?:apps|itunes)\.apple\.com\/(?:([a-z]{2})\/)?(app|developer)\/(?:[^/?#]+\/)?id(\d+)(?:[/?#].*)?$/i

const RAW_ID_REGEX = /^(?:id)?(\d{5,15})$/i

function pushUnique(list: string[], value: string, limit: number): void {
  if (!list.includes(value) && list.length < limit) {
    list.push(value)
  }
}

/**
 * Parses one or more pasted App Store URLs (app pages, developer pages, or raw numeric IDs)
 * and extracts normalized artistId, trackId list, and storefront country codes.
 */
export function parseAppStoreInput(rawText: string): ParsedAppStoreInput {
  const tokens = rawText
    .split(/[\n,\s]+/)
    .map(t => t.trim())
    .filter(Boolean)

  let artistId: string | undefined
  const apps: string[] = []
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
        if (kind === 'developer') {
          if (!artistId) {
            artistId = id
          }
        } else {
          pushUnique(apps, id, MAX_APPS_INPUT)
        }
      }
      continue
    }

    const rawIdMatch = RAW_ID_REGEX.exec(token)
    if (rawIdMatch?.[1]) {
      pushUnique(apps, rawIdMatch[1], MAX_APPS_INPUT)
      continue
    }

    unrecognized.push(token)
  }

  return {
    artistId,
    apps,
    countries,
    unrecognized,
  }
}
