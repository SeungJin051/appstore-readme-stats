import { resolveStoreKind, type StoreKind } from '@/services/types'
import { escapeXml, truncateByVisualWidth } from '@/shared/xml'
import { resolveTheme, type ThemeName } from '@/themes'
import {
  buildAutoThemeStyle,
  CARD_HEIGHT,
  CARD_WIDTH,
  FONT_DISPLAY,
  FONT_TEXT,
  renderCardShell,
} from './squircle'

export interface ErrorCardOptions {
  store?: StoreKind
  label?: string
  title?: string
  message: string
  hint?: string
  theme?: ThemeName | string
  colorScheme?: 'auto' | 'light' | 'dark'
}

/**
 * Renders a valid, quiet fallback SVG card when apps cannot be fetched or inputs are invalid.
 */
export function renderErrorCard(options: ErrorCardOptions): string {
  const store = resolveStoreKind(options.store)
  const storeLabel = escapeXml(
    options.label ??
      (store === 'unified'
        ? 'App Store · Google Play'
        : store === 'playstore'
          ? 'Google Play'
          : 'App Store')
  )
  const resolved = resolveTheme(options.theme)
  const scheme = options.colorScheme ?? 'auto'
  const theme = scheme === 'dark' && resolved.darkTheme ? resolved.darkTheme : resolved.theme
  const darkTheme = scheme === 'auto' ? resolved.darkTheme : undefined
  const defaultTitle =
    store === 'unified'
      ? 'Mobile Card Unavailable'
      : store === 'playstore'
        ? 'Google Play Card Unavailable'
        : 'App Store Card Unavailable'
  const defaultHint =
    store === 'unified'
      ? 'Verify App Store and Google Play inputs.'
      : store === 'playstore'
        ? 'Verify play_developer, play_apps, and play_country.'
        : 'Verify artist_id, apps, and countries (e.g. kr,us).'
  const titleText = escapeXml(truncateByVisualWidth(options.title ?? defaultTitle, 22))
  const messageText = escapeXml(truncateByVisualWidth(options.message, 30))
  const hintText = escapeXml(truncateByVisualWidth(options.hint ?? defaultHint, 34))

  return [
    `<svg width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${titleText}">`,
    `<title>${titleText}</title>`,
    darkTheme ? buildAutoThemeStyle(theme, darkTheme) : '',
    renderCardShell(theme),
    `<text class="as-muted" x="24" y="28" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${storeLabel}</text>`,
    `<text class="as-title" x="24" y="52" fill="${theme.title}" font-family="${FONT_DISPLAY}" font-size="19" font-weight="600" letter-spacing="-0.37">${titleText}</text>`,
    `<line class="as-line" x1="24" y1="68" x2="471" y2="68" stroke="${theme.border}" stroke-width="1"/>`,
    `<text class="as-primary" x="24" y="102" fill="${theme.textPrimary}" font-family="${FONT_TEXT}" font-size="14" font-weight="600" letter-spacing="-0.22">${messageText}</text>`,
    `<text class="as-muted" x="24" y="126" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="13" font-weight="400" letter-spacing="-0.15">${hintText}</text>`,
    `<text class="as-accent" x="24" y="168" fill="${theme.accent}" font-family="${FONT_TEXT}" font-size="12" font-weight="400" letter-spacing="-0.12">github.com/SeungJin051/appstore-readme-stats</text>`,
    '</svg>',
  ].join('')
}
