import { escapeXml, truncateByVisualWidth } from '@/shared/xml'
import { resolveTheme, type ThemeName } from '@/themes'
import { CARD_HEIGHT, CARD_WIDTH, FONT_FAMILY } from './squircle'

export interface ErrorCardOptions {
  title?: string
  message: string
  hint?: string
  theme?: ThemeName | string
}

/**
 * Renders a valid, helpful fallback SVG card when apps cannot be fetched or input parameters are invalid.
 */
export function renderErrorCard(options: ErrorCardOptions): string {
  const { theme } = resolveTheme(options.theme)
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
    `<rect x="0.5" y="0.5" width="${CARD_WIDTH - 1}" height="${CARD_HEIGHT - 1}" rx="12" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>`,
    // Minimal alert glyph
    `<rect x="24" y="24" width="32" height="32" rx="8" fill="${theme.pillBg}"/>`,
    `<text x="40" y="45" text-anchor="middle" fill="${theme.accent}" font-family="${FONT_FAMILY}" font-size="16" font-weight="700">!</text>`,
    `<text x="68" y="38" fill="${theme.title}" font-family="${FONT_FAMILY}" font-size="15" font-weight="700">${titleText}</text>`,
    `<text x="68" y="54" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="11" font-weight="500">appstore-readme-stats</text>`,
    `<rect x="24" y="74" width="447" height="96" rx="10" fill="${theme.pillBg}"/>`,
    `<text x="40" y="106" fill="${theme.textPrimary}" font-family="${FONT_FAMILY}" font-size="13" font-weight="600">${messageText}</text>`,
    `<text x="40" y="131" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="11.5" font-weight="500">${hintText}</text>`,
    `<text x="40" y="154" fill="${theme.accent}" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="600">github.com/SeungJin051/appstore-readme-stats</text>`,
    '</svg>',
  ].join('')
}
