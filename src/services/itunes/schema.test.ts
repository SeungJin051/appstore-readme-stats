import { describe, expect, it } from 'vitest'
import { parsePortfolioInput } from './schema'

describe('parsePortfolioInput', () => {
  it('parses valid hybrid artistId + apps input and deduplicates preserving country priority', () => {
    const parsed = parsePortfolioInput({
      artistId: '123456',
      apps: '111, 222, 111',
      excludeApps: '999, 888, 999',
      countries: 'KR, us, kr, jp',
      themes: 'apple-light, github-dark, apple-light',
      title: '  Genie · App Store  ',
      hide: 'ratings, since',
    })

    expect(parsed).toEqual({
      artistId: '123456',
      apps: ['111', '222'],
      excludeApps: ['999', '888'],
      countries: ['kr', 'us', 'jp'],
      themes: ['apple-light', 'github-dark'],
      title: 'Genie · App Store',
      hide: ['ratings', 'since'],
    })
  })

  it('defaults countries to us and themes to auto', () => {
    const parsed = parsePortfolioInput({ apps: '987654321' })
    expect(parsed.countries).toEqual(['us'])
    expect(parsed.themes).toEqual(['auto'])
    expect(parsed.hide).toEqual([])
  })

  it('rejects missing both artistId and apps', () => {
    expect(() => parsePortfolioInput({})).toThrow(/artistId or apps/i)
  })

  it('rejects more than 5 countries or more than 15 apps', () => {
    expect(() => parsePortfolioInput({ apps: '123', countries: 'kr,us,jp,gb,de,fr' })).toThrow(
      /5 countries/i
    )

    const sixteenApps = Array.from({ length: 16 }, (_, i) => String(1000 + i)).join(',')
    expect(() => parsePortfolioInput({ apps: sixteenApps })).toThrow(/15 app IDs/i)
  })

  it('rejects non-numeric IDs or invalid theme names', () => {
    expect(() => parsePortfolioInput({ artistId: 'abc' })).toThrow(/numeric/i)
    expect(() => parsePortfolioInput({ apps: '123', themes: 'neon-pink' })).toThrow(
      /Unsupported theme/i
    )
  })

  it('sanitizes control chars in title and enforces max 50 excludeApps', () => {
    const parsed = parsePortfolioInput({
      apps: '123',
      title: 'Hello\r\nWorld',
    })
    expect(parsed.title).toBe('Hello World')

    const fiftyOneExcluded = Array.from({ length: 51 }, (_, i) => String(1000 + i)).join(',')
    expect(() => parsePortfolioInput({ apps: '123', excludeApps: fiftyOneExcluded })).toThrow(
      /50 excluded/i
    )
  })
})
