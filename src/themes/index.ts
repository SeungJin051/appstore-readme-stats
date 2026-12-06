export interface CardTheme {
  /** Card background color ('none' supported for transparent theme) */
  bg: string
  /** Outer card border stroke color */
  border: string
  /** Header title text color */
  title: string
  /** Primary metric & app title color */
  textPrimary: string
  /** Secondary labels, metadata & captions */
  textMuted: string
  /** Accent color for badges and highlights */
  accent: string
  /** Star rating icon color */
  star: string
  /** Subtle surface fill for pills, chips, and inset panels */
  pillBg: string
}

export const THEMES = {
  'apple-light': {
    bg: '#FFFFFF',
    border: '#E5E5EA',
    title: '#1D1D1F',
    textPrimary: '#1D1D1F',
    textMuted: '#6E6E73',
    accent: '#007AFF',
    star: '#FF9500',
    pillBg: '#F2F2F7',
  },
  'apple-dark': {
    bg: '#1C1C1E',
    border: '#38383A',
    title: '#F5F5F7',
    textPrimary: '#F5F5F7',
    textMuted: '#98989D',
    accent: '#0A84FF',
    star: '#FF9F0A',
    pillBg: '#2C2C2E',
  },
  'github-dark': {
    bg: '#0D1117',
    border: '#30363D',
    title: '#F0F6FC',
    textPrimary: '#E6EDF3',
    textMuted: '#8B949E',
    accent: '#58A6FF',
    star: '#FFB800',
    pillBg: '#161B22',
  },
  transparent: {
    bg: 'none',
    border: 'rgba(128, 128, 128, 0.28)',
    title: '#6E7781',
    textPrimary: '#57606A',
    textMuted: '#8C959F',
    accent: '#007AFF',
    star: '#FF9F0A',
    pillBg: 'rgba(128, 128, 128, 0.12)',
  },
} as const satisfies Record<string, CardTheme>

export type ThemeName = keyof typeof THEMES

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[]

export const DEFAULT_THEME: ThemeName = 'apple-light'

export function isThemeName(value: string): value is ThemeName {
  return Object.prototype.hasOwnProperty.call(THEMES, value)
}

export function resolveTheme(name?: string): { name: ThemeName; theme: CardTheme } {
  const normalized = name?.trim().toLowerCase() ?? ''
  if (isThemeName(normalized)) {
    return { name: normalized, theme: THEMES[normalized] }
  }
  return { name: DEFAULT_THEME, theme: THEMES[DEFAULT_THEME] }
}
