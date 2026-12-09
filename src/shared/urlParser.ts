import {
  isNumericPlayDeveloperId,
  isValidPlayPackageId,
  PLAY_COUNTRY_REGEX,
  PLAY_LANG_REGEX,
} from '@/services/playstore/schema'
import { MAX_APPS_INPUT, MAX_COUNTRIES } from './constants'

export interface ParsedAppStoreInput {
  artistId?: string
  artistCountry?: string
  apps: string[]
  appCountries: Record<string, string>
  countries: string[]
  unrecognized: string[]
}

export interface ParsedStoreInput extends ParsedAppStoreInput {
  playDeveloper?: string
  playApps: string[]
  playCountry?: string
  playLang?: string
}

export interface ParseAppStoreOptions {
  maxApps?: number
}

const APP_STORE_URL_REGEX =
  /^(?:https?:\/\/)?(?:geo\.)?(?:apps|itunes)\.apple\.com\/(?:([a-z]{2})\/)?(app|developer|artist)\/(?:[^/?#]+\/)?id([1-9]\d{4,14})(?:[/?#].*)?$/i

const PLAY_STORE_URL_REGEX =
  /^(?:https?:\/\/)?play\.google\.com\/store\/apps\/(details|dev|developer)(?:\/[^?#]*)?\?(.+)$/i

const RAW_ID_REGEX = /^(?:id)?([1-9]\d{4,14})$/i

const KNOWN_REVERSE_DNS_PREFIXES = new Set([
  'com',
  'org',
  'net',
  'io',
  'ai',
  'app',
  'dev',
  'co',
  'me',
  'gov',
  'edu',
  'xyz',
  'gg',
  'tv',
  'kr',
  'jp',
  'de',
  'uk',
  'fr',
  'br',
  'in',
  'cn',
  'ru',
  'ca',
  'au',
])

const NON_PACKAGE_TRAILING_SEGMENTS = new Set([
  'com',
  'org',
  'net',
  'html',
  'htm',
  'svg',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'json',
  'yml',
  'yaml',
  'md',
  'txt',
])

function pushUnique(list: string[], value: string, limit: number): void {
  if (!list.includes(value) && list.length < limit) {
    list.push(value)
  }
}

function stripSurroundingPunctuation(token: string): string {
  return token.replace(/^[("'<>[\]]+|[.,;:!?)"'<>[\]]+$/g, '')
}

function isLikelyRawPlayPackageId(token: string): boolean {
  if (!isValidPlayPackageId(token)) return false
  const segments = token.split('.')
  const first = segments[0]?.toLowerCase() ?? ''
  const last = segments[segments.length - 1]?.toLowerCase() ?? ''
  if (NON_PACKAGE_TRAILING_SEGMENTS.has(last)) return false
  if (segments.length >= 3) return true
  return KNOWN_REVERSE_DNS_PREFIXES.has(first)
}

function parsePlayStoreUrl(token: string): {
  kind: 'details' | 'dev' | 'developer'
  id: string
  country?: string
  lang?: string
} | null {
  const match = PLAY_STORE_URL_REGEX.exec(token)
  if (!match) return null

  const kind = match[1]?.toLowerCase() as 'details' | 'dev' | 'developer' | undefined
  const queryPart = match[2]?.split('#')[0]
  if (!kind || !queryPart) return null

  const params = new URLSearchParams(queryPart)
  const rawId = params.get('id')?.trim()
  if (!rawId) return null

  if (kind === 'details' && !isValidPlayPackageId(rawId)) {
    return null
  }
  if (kind === 'dev' && !isNumericPlayDeveloperId(rawId)) {
    return null
  }

  const rawGl = params.get('gl')?.trim().toLowerCase()
  const rawHl = params.get('hl')?.trim()
  const country = rawGl && PLAY_COUNTRY_REGEX.test(rawGl) ? rawGl : undefined
  const lang = rawHl && PLAY_LANG_REGEX.test(rawHl) ? rawHl : undefined

  return {
    kind,
    id: rawId,
    country,
    lang,
  }
}

/**
 * Parses one or more pasted App Store and/or Google Play Store URLs, numeric Apple IDs,
 * or Android package names into structured App Store and Google Play identifiers.
 */
export function parseStoreInput(
  rawText: string,
  options: ParseAppStoreOptions = {}
): ParsedStoreInput {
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

  let playDeveloper: string | undefined
  const playApps: string[] = []
  let playCountry: string | undefined
  let playLang: string | undefined

  const unrecognized: string[] = []

  for (const token of tokens) {
    const appStoreMatch = APP_STORE_URL_REGEX.exec(token)
    if (appStoreMatch) {
      const country = appStoreMatch[1]?.toLowerCase()
      const kind = appStoreMatch[2]?.toLowerCase()
      const id = appStoreMatch[3]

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

    const playMatch = parsePlayStoreUrl(token)
    if (playMatch) {
      if (playMatch.country && !playCountry) {
        playCountry = playMatch.country
      }
      if (playMatch.lang && !playLang) {
        playLang = playMatch.lang
      }
      if (playMatch.kind === 'details') {
        pushUnique(playApps, playMatch.id, maxApps)
      } else if (!playDeveloper) {
        playDeveloper = playMatch.id
      }
      continue
    }

    const rawIdMatch = RAW_ID_REGEX.exec(token)
    if (rawIdMatch?.[1]) {
      pushUnique(apps, rawIdMatch[1], maxApps)
      continue
    }

    if (isLikelyRawPlayPackageId(token)) {
      pushUnique(playApps, token, maxApps)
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
    playDeveloper,
    playApps,
    playCountry,
    playLang,
    unrecognized,
  }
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
