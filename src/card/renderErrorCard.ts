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
  title?: string
  message: string
  hint?: string
  theme?: ThemeName | string
}

/**
 * Renders a valid, quiet Apple-styled fallback SVG card when apps cannot be fetched or inputs are invalid.
 */
export function renderErrorCard(options: ErrorCardOptions): string {
  const { theme, darkTheme, isAuto } = resolveTheme(options.theme)
  const titleText = escapeXml(
    truncateByVisualWidth(options.title ?? 'App Store Card Unavailable', 26)
  )
  const messageText = escapeXml(truncateByVisualWidth(options.message, 38))
  const hintText = escapeXml(
    truncateByVisualWidth(
      options.hint ?? 'Verify your artist_id / apps and storefront countries (e.g. kr,us).',
      42
    )
  )

  return [
    `<svg width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${titleText}">`,
    `<title>${titleText}</title>`,
    isAuto ? buildAutoThemeStyle(theme, darkTheme) : '',
    renderCardShell(theme),
    `<text class="as-muted" x="24" y="28" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">App Store</text>`,
    `<text class="as-title" x="24" y="52" fill="${theme.title}" font-family="${FONT_DISPLAY}" font-size="19" font-weight="600" letter-spacing="-0.37">${titleText}</text>`,
    `<line class="as-line" x1="24" y1="68" x2="471" y2="68" stroke="${theme.border}" stroke-width="1"/>`,
    `<text class="as-primary" x="24" y="102" fill="${theme.textPrimary}" font-family="${FONT_TEXT}" font-size="14" font-weight="600" letter-spacing="-0.22">${messageText}</text>`,
    `<text class="as-muted" x="24" y="126" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="13" font-weight="400" letter-spacing="-0.15">${hintText}</text>`,
    `<text class="as-accent" x="24" y="168" fill="${theme.accent}" font-family="${FONT_TEXT}" font-size="12" font-weight="400" letter-spacing="-0.12">github.com/SeungJin051/appstore-readme-stats</text>`,
    '</svg>',
  ].join('')
}
