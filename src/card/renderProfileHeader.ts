import type { ProfileHeaderData } from '@/services/profile/schema'
import { escapeXml, measureVisualWidth, truncateByVisualWidth } from '@/shared/xml'
import { resolveTheme, type ThemeName } from '@/themes'
import {
  buildAutoThemeStyle,
  buildProductShadowDef,
  buildSquircleClipDef,
  CARD_RADIUS,
  FONT_DISPLAY,
  FONT_TEXT,
  HEADER_HEIGHT,
  HEADER_WIDTH,
  renderCardShellWithSize,
  renderSquircleIcon,
} from './squircle'

export interface RenderProfileHeaderOptions {
  theme?: ThemeName | string
  colorScheme?: 'auto' | 'light' | 'dark'
  showAvatar?: boolean
  allowExternalIcons?: boolean
}

/**
 * Pure TypeScript Apple Editorial Profile Header SVG (`868x136`).
 * Follows the exact restrained typography & right-aligned metadata grammar of Spotlight/Dock cards:
 * zero status pills, zero green dots, zero decorative gradients.
 */
export function renderProfileHeaderCard(
  data: ProfileHeaderData,
  options: RenderProfileHeaderOptions = {}
): string {
  const resolved = resolveTheme(options.theme)
  const scheme = options.colorScheme ?? 'auto'
  const theme = scheme === 'dark' && resolved.darkTheme ? resolved.darkTheme : resolved.theme
  const darkTheme = scheme === 'auto' ? resolved.darkTheme : undefined
  const isAuto = Boolean(darkTheme)

  const displayName = data.name.trim() || data.handle || 'Developer'
  const role = data.role?.trim() || ''
  const bio = data.bio?.trim() || ''
  const rightMeta = data.status?.trim() || ''
  const handleText = data.handle ? `@${data.handle.replace(/^@/, '')}` : ''

  const hasAvatar = Boolean(
    options.showAvatar && (data.avatarDataUri || (options.allowExternalIcons && data.avatarUrl))
  )
  const avatarSize = 68
  const contentX = hasAvatar ? 120 : 34

  // Right-aligned 2-line Apple metadata (mirrors Spotlight's version + storefront right column)
  const rightTopText = handleText ? truncateByVisualWidth(handleText, 22) : ''
  const rightSubText = rightMeta ? truncateByVisualWidth(rightMeta, 26) : ''
  const hasRightTop = Boolean(rightTopText)
  const hasRightSub = Boolean(rightSubText)
  const rightBlockWidth = Math.max(
    hasRightTop ? Math.ceil(measureVisualWidth(rightTopText) * 12.5) : 0,
    hasRightSub ? Math.ceil(measureVisualWidth(rightSubText) * 11) : 0
  )

  const rightReserve = rightBlockWidth > 0 ? rightBlockWidth + 56 : 34
  const eyebrowMaxUnits = Math.max(18, Math.floor((HEADER_WIDTH - contentX - rightReserve) / 10.5))
  const nameMaxUnits = Math.max(14, Math.floor((HEADER_WIDTH - contentX - rightReserve) / 22))
  const bioMaxUnits = Math.max(24, Math.floor((HEADER_WIDTH - contentX - 36) / 12.2))

  const truncatedRole = role ? truncateByVisualWidth(role, eyebrowMaxUnits) : ''
  const truncatedName = truncateByVisualWidth(displayName, nameMaxUnits)
  const truncatedBio = bio ? truncateByVisualWidth(bio, bioMaxUnits) : ''

  // Clean vertical rhythm adapting to optional role/bio
  const hasRole = Boolean(truncatedRole)
  const hasBio = Boolean(truncatedBio)
  const roleY = hasBio ? 41 : 50
  const nameY = hasRole && hasBio ? 76 : hasRole ? 86 : hasBio ? 65 : 78
  const bioY = hasRole ? 104 : 96

  const defsParts: string[] = []
  if (hasAvatar) {
    defsParts.push(buildProductShadowDef(), buildSquircleClipDef(avatarSize))
  }
  const defsSvg = defsParts.length > 0 ? `<defs>${defsParts.join('')}</defs>` : ''
  const styleSvg = isAuto ? buildAutoThemeStyle(theme, darkTheme) : ''

  const avatarSvg = hasAvatar
    ? renderSquircleIcon({
        x: 32,
        y: Math.round((HEADER_HEIGHT - avatarSize) / 2),
        size: avatarSize,
        appName: displayName,
        seed: data.handle || displayName,
        iconDataUri: data.avatarDataUri,
        externalUrl: data.avatarUrl,
        allowExternalIcons: options.allowExternalIcons,
      })
    : ''

  const roleSvg = hasRole
    ? `<text class="as-muted" x="${contentX}" y="${roleY}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="12" font-weight="400" letter-spacing="-0.08">${escapeXml(truncatedRole)}</text>`
    : ''

  const nameFontSize = measureVisualWidth(truncatedName) > 22 ? 26 : 30
  const nameSvg = `<text class="as-title" x="${contentX}" y="${nameY}" fill="${escapeXml(theme.title)}" font-family="${FONT_DISPLAY}" font-size="${nameFontSize}" font-weight="600" letter-spacing="-0.6">${escapeXml(truncatedName)}</text>`

  const bioSvg = hasBio
    ? `<text class="as-muted" x="${contentX}" y="${bioY}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="13.5" font-weight="400" letter-spacing="-0.12">${escapeXml(truncatedBio)}</text>`
    : ''

  const rightX = HEADER_WIDTH - 34
  const rightTopY = hasRightSub ? 46 : 52
  const rightSubY = hasRightTop ? 65 : 52

  const rightTopSvg = hasRightTop
    ? `<text class="as-accent" x="${rightX}" y="${rightTopY}" text-anchor="end" fill="${escapeXml(theme.accent)}" font-family="${FONT_TEXT}" font-size="13" font-weight="600" letter-spacing="-0.15">${escapeXml(rightTopText)}</text>`
    : ''

  const rightSubSvg = hasRightSub
    ? `<text class="as-muted" x="${rightX}" y="${rightSubY}" text-anchor="end" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="400" letter-spacing="-0.08">${escapeXml(rightSubText)}</text>`
    : ''

  const ariaLabel = `${displayName}${role ? ` — ${role}` : ''}`

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${HEADER_WIDTH}" height="${HEADER_HEIGHT}" viewBox="0 0 ${HEADER_WIDTH} ${HEADER_HEIGHT}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
    `<title>${escapeXml(ariaLabel)}</title>`,
    styleSvg,
    defsSvg,
    renderCardShellWithSize(theme, HEADER_WIDTH, HEADER_HEIGHT, CARD_RADIUS),
    avatarSvg,
    roleSvg,
    nameSvg,
    bioSvg,
    rightTopSvg,
    rightSubSvg,
    '</svg>',
  ].join('')
}
