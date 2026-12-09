export interface CardTheme {
  /** Card background color ('none' supported for transparent theme) */
  bg: string
  /** Outer card 1px hairline border color */
  border: string
  /** Headline & developer title color */
  title: string
  /** Primary metric & app title color */
  textPrimary: string
  /** Secondary captions & muted metadata */
  textMuted: string
  /** Single Apple interactive accent (#0066cc on light, #2997ff on dark) */
  accent: string
  /** Star rating glyph color (monochrome ink on Apple surfaces) */
  star: string
  /** Subtle secondary surface fill (Parchment #f5f5f7 on light, #2a2a2c on dark) */
  pillBg: string
}

export interface ThemeDefinition extends CardTheme {
  /** Display label used automatically by the Web Builder */
  label: string
  /** Surface brightness used automatically by the Web Builder preview backdrop */
  appearance: 'light' | 'dark'
}

export const THEMES = {
  'apple-light': {
    label: 'Light',
    appearance: 'light',
    bg: '#ffffff',
    border: '#e0e0e0',
    title: '#1d1d1f',
    textPrimary: '#1d1d1f',
    textMuted: '#6e6e73',
    accent: '#0066cc',
    star: '#1d1d1f',
    pillBg: '#f5f5f7',
  },
  'apple-dark': {
    label: 'Dark',
    appearance: 'dark',
    bg: '#272729',
    border: '#3a3a3d',
    title: '#ffffff',
    textPrimary: '#ffffff',
    textMuted: '#cccccc',
    accent: '#2997ff',
    star: '#ffffff',
    pillBg: '#2a2a2c',
  },
  'github-dark': {
    label: 'GitHub Dark',
    appearance: 'dark',
    bg: '#0D1117',
    border: '#30363D',
    title: '#ffffff',
    textPrimary: '#ffffff',
    textMuted: '#cccccc',
    accent: '#2997ff',
    star: '#ffffff',
    pillBg: '#161b22',
  },
  transparent: {
    label: 'Transparent',
    appearance: 'light',
    bg: 'none',
    border: 'rgba(122, 122, 122, 0.28)',
    title: '#1d1d1f',
    textPrimary: '#1d1d1f',
    textMuted: '#5c5c61',
    accent: '#0066cc',
    star: '#1d1d1f',
    pillBg: 'rgba(142, 142, 147, 0.16)',
  },
  'play-light': {
    label: 'Play Light',
    appearance: 'light',
    bg: '#ffffff',
    border: '#dadce0',
    title: '#202124',
    textPrimary: '#202124',
    textMuted: '#5f6368',
    accent: '#01875f',
    star: '#01875f',
    pillBg: '#f1f3f4',
  },
  'play-dark': {
    label: 'Play Dark',
    appearance: 'dark',
    bg: '#202124',
    border: '#3c4043',
    title: '#ffffff',
    textPrimary: '#e8eaed',
    textMuted: '#9aa0a6',
    accent: '#34a853',
    star: '#34a853',
    pillBg: '#2d2e30',
  },
} as const satisfies Record<string, ThemeDefinition>

/**
 * Dark-mode palette paired with `transparent` so transparent cards remain WCAG AA crisp on dark backgrounds.
 */
export const TRANSPARENT_DARK_THEME: CardTheme = {
  bg: 'none',
  border: 'rgba(255, 255, 255, 0.2)',
  title: '#ffffff',
  textPrimary: '#f5f5f7',
  textMuted: '#b8b8be',
  accent: '#2997ff',
  star: '#ffffff',
  pillBg: 'rgba(255, 255, 255, 0.12)',
}

export type StaticThemeName = keyof typeof THEMES
export type ThemeName = 'auto' | StaticThemeName

export const STATIC_THEME_NAMES = Object.keys(THEMES) as StaticThemeName[]
export const THEME_NAMES: ThemeName[] = ['auto', ...STATIC_THEME_NAMES]

export const DEFAULT_THEME: ThemeName = 'auto'

export function isThemeName(value: string): value is ThemeName {
  return value === 'auto' || Object.prototype.hasOwnProperty.call(THEMES, value)
}

export function getThemeLabel(name: ThemeName): string {
  return name === 'auto' ? 'Auto (Light / Dark)' : THEMES[name].label
}

export function getThemeAppearance(name: ThemeName): 'auto' | 'light' | 'dark' {
  return name === 'auto' ? 'auto' : THEMES[name].appearance
}

export function resolveTheme(name?: string): {
  name: ThemeName
  theme: CardTheme
  darkTheme?: CardTheme
  isAuto: boolean
} {
  const normalized = name?.trim().toLowerCase() ?? ''
  if (normalized === 'auto') {
    return {
      name: 'auto',
      theme: THEMES['apple-light'],
      darkTheme: THEMES['github-dark'],
      isAuto: true,
    }
  }
  if (normalized === 'transparent') {
    return {
      name: 'transparent',
      theme: THEMES.transparent,
      darkTheme: TRANSPARENT_DARK_THEME,
      isAuto: true,
    }
  }
  if (Object.prototype.hasOwnProperty.call(THEMES, normalized)) {
    const key = normalized as StaticThemeName
    return { name: key, theme: THEMES[key], isAuto: false }
  }
  return { name: 'apple-light', theme: THEMES['apple-light'], isAuto: false }
}
