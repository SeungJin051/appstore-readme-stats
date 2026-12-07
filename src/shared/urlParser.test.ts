import { describe, expect, it } from 'vitest'
import { parseAppStoreInput } from './urlParser'

describe('parseAppStoreInput', () => {
  it('extracts country and trackId from Korean and US App Store app URLs', () => {
    const result = parseAppStoreInput(`
      https://apps.apple.com/kr/app/%EC%B9%B4%EC%B9%B4%EC%98%A4%ED%86%A1/id362057947
      https://apps.apple.com/us/app/facebook/id284882215?l=ko
    `)

    expect(result).toEqual({
      artistId: undefined,
      apps: ['362057947', '284882215'],
      countries: ['kr', 'us'],
      unrecognized: [],
    })
  })

  it('extracts artistId from developer URLs and merges with additional individual app URLs', () => {
    const result = parseAppStoreInput(`
      https://apps.apple.com/kr/developer/genie-studio/id123456789
      https://itunes.apple.com/jp/app/company-app/id987654321?mt=8
      https://apps.apple.com/app/id555666777
    `)

    expect(result).toEqual({
      artistId: '123456789',
      apps: ['987654321', '555666777'],
      countries: ['kr', 'jp'],
      unrecognized: [],
    })
  })

  it('handles raw numeric IDs, deduplication, and flags unrecognized strings', () => {
    const result = parseAppStoreInput('id362057947, 362057947, 284882215, not-a-url')
    expect(result).toEqual({
      artistId: undefined,
      apps: ['362057947', '284882215'],
      countries: [],
      unrecognized: ['not-a-url'],
    })
  })

  it('supports geo.itunes.apple.com, /artist/ URLs, surrounding punctuation, and custom maxApps', () => {
    const result = parseAppStoreInput(
      '(https://geo.itunes.apple.com/us/artist/google/id281956209), <https://geo.apps.apple.com/gb/app/demo/id999888777>.'
    )
    expect(result).toEqual({
      artistId: '281956209',
      apps: ['999888777'],
      countries: ['us', 'gb'],
      unrecognized: [],
    })

    const manyIds = Array.from({ length: 20 }, (_, i) => String(10000 + i)).join(', ')
    expect(parseAppStoreInput(manyIds).apps).toHaveLength(15)
    expect(parseAppStoreInput(manyIds, { maxApps: 50 }).apps).toHaveLength(20)
  })
})
