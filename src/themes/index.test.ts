import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, isThemeName, resolveTheme, THEME_NAMES, THEMES } from './index'

describe('themes registry', () => {
  it('exposes the 4 required default themes with all CardTheme tokens', () => {
    expect(THEME_NAMES).toEqual(['apple-light', 'apple-dark', 'github-dark', 'transparent'])

    for (const name of THEME_NAMES) {
      const theme = THEMES[name]
      expect(theme.bg).toBeTruthy()
      expect(theme.border).toBeTruthy()
      expect(theme.title).toBeTruthy()
      expect(theme.textPrimary).toBeTruthy()
      expect(theme.textMuted).toBeTruthy()
      expect(theme.accent).toBeTruthy()
      expect(theme.star).toBeTruthy()
      expect(theme.pillBg).toBeTruthy()
    }

    expect(THEMES['github-dark'].bg).toBe('#0D1117')
    expect(THEMES.transparent.bg).toBe('none')
  })

  it('resolves valid themes case-insensitively and falls back to apple-light', () => {
    expect(isThemeName('apple-dark')).toBe(true)
    expect(isThemeName('unknown-theme')).toBe(false)

    expect(resolveTheme('GITHUB-DARK').name).toBe('github-dark')
    expect(resolveTheme('invalid').name).toBe(DEFAULT_THEME)
    expect(resolveTheme(undefined).name).toBe(DEFAULT_THEME)
  })
})
