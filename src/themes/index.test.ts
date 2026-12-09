import { describe, expect, it } from 'vitest'
import {
  getThemeAppearance,
  getThemeLabel,
  isThemeName,
  resolveTheme,
  STATIC_THEME_NAMES,
  THEME_NAMES,
  THEMES,
} from './index'

describe('themes registry', () => {
  it('exposes auto plus built-in static themes with complete CardTheme tokens and metadata', () => {
    expect(STATIC_THEME_NAMES).toEqual(
      expect.arrayContaining([
        'apple-light',
        'apple-dark',
        'github-dark',
        'play-light',
        'play-dark',
        'transparent',
      ])
    )
    expect(THEME_NAMES).toContain('auto')
    expect(THEME_NAMES).toEqual(['auto', ...STATIC_THEME_NAMES])

    for (const name of STATIC_THEME_NAMES) {
      const theme = THEMES[name]
      expect(theme.label.trim().length).toBeGreaterThan(0)
      expect(['light', 'dark', 'auto']).toContain(theme.appearance)
      expect(theme.bg).toBeTruthy()
      expect(theme.border).toBeTruthy()
      expect(theme.title).toBeTruthy()
      expect(theme.textPrimary).toBeTruthy()
      expect(theme.textMuted).toBeTruthy()
      expect(theme.accent).toBeTruthy()
      expect(theme.star).toBeTruthy()
      expect(theme.pillBg).toBeTruthy()
    }

    expect(getThemeLabel('auto')).toBe('Auto (Light / Dark)')
    expect(getThemeAppearance('auto')).toBe('auto')
    expect(getThemeAppearance('apple-light')).toBe('light')
    expect(getThemeAppearance('github-dark')).toBe('dark')
    expect(getThemeAppearance('play-light')).toBe('light')
    expect(getThemeAppearance('play-dark')).toBe('dark')
    expect(THEMES['play-light'].accent).toBe('#01875f')
    expect(THEMES['play-dark'].accent).toBe('#34a853')
    expect(THEMES['github-dark'].bg).toBe('#0D1117')
    expect(THEMES.transparent.bg).toBe('none')
  })

  it('resolves auto and static themes case-insensitively and falls back to apple-light', () => {
    expect(isThemeName('auto')).toBe(true)
    expect(isThemeName('apple-dark')).toBe(true)
    expect(isThemeName('unknown-theme')).toBe(false)

    const autoResolved = resolveTheme('AUTO')
    expect(autoResolved.name).toBe('auto')
    expect(autoResolved.isAuto).toBe(true)

    const darkResolved = resolveTheme('GITHUB-DARK')
    expect(darkResolved.name).toBe('github-dark')
    expect(darkResolved.isAuto).toBe(false)

    const transparentResolved = resolveTheme('transparent')
    expect(transparentResolved.name).toBe('transparent')
    expect(transparentResolved.isAuto).toBe(true)
    expect(transparentResolved.darkTheme?.bg).toBe('none')
    expect(transparentResolved.darkTheme?.title).toBe('#ffffff')

    expect(resolveTheme('invalid').name).toBe('apple-light')
    expect(resolveTheme(undefined).name).toBe('apple-light')
  })
})
