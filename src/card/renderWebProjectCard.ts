import { extractDisplayUrlPath, type WebProjectCardData } from '@/services/web/schema'
import { escapeXml, truncateByVisualWidth } from '@/shared/xml'
import { resolveTheme, type ThemeName } from '@/themes'
import {
  buildAutoThemeStyle,
  buildSquirclePath,
  CARD_RADIUS,
  CARD_WIDTH,
  FONT_DISPLAY,
  FONT_TEXT,
  HEADER_WIDTH,
  renderCardShellWithSize,
} from './squircle'

export const WEB_CARD_WIDTH = CARD_WIDTH // 495 (2-column Bento slot)
export const WEB_CARD_HEIGHT = 346
export const WEB_CARD_COMPACT_HEIGHT = 226
export const WEB_WIDE_WIDTH = HEADER_WIDTH // 868 (100% full width matching Profile Header)
export const WEB_WIDE_HEIGHT = 248
export const WEB_WIDE_COMPACT_HEIGHT = 148

export interface RenderWebProjectCardOptions {
  theme?: ThemeName | string
  colorScheme?: 'auto' | 'light' | 'dark'
  /**
   * Defaults to `false` to enforce Guardrail #1 (no external `<image href="https://...">` in README SVGs).
   * Only set to `true` for live browser preview inside the static Playground.
   */
  allowExternalIcons?: boolean
}

function isSafeDataUri(uri?: string): uri is string {
  return Boolean(uri && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(uri))
}

function isSafePreviewUrl(url?: string): url is string {
  return Boolean(url && /^https:\/\/.+/i.test(url) && !/\.webp(\?.*)?$/i.test(url))
}

function deterministicIdSuffix(seed: string): string {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36).slice(0, 6)
}

function wrapTextLines(text: string, maxUnitsPerLine: number, maxLines: number): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized || maxLines <= 0) return []

  const lines: string[] = []
  let remaining = normalized

  for (let i = 0; i < maxLines && remaining; i++) {
    if (i === maxLines - 1) {
      lines.push(truncateByVisualWidth(remaining, maxUnitsPerLine))
      break
    }

    const fit = truncateByVisualWidth(remaining, maxUnitsPerLine)
    if (fit === remaining) {
      lines.push(fit)
      break
    }

    const cleanFit = fit.endsWith('…') ? fit.slice(0, -1) : fit
    const lastSpace = cleanFit.lastIndexOf(' ')
    const cutIdx = lastSpace > cleanFit.length * 0.5 ? lastSpace : cleanFit.length
    const line = remaining.slice(0, cutIdx).trim()
    if (!line) break
    lines.push(line)
    remaining = remaining.slice(cutIdx).trim()
  }

  return lines
}

function renderExternalLinkArrow(x: number, y: number, color: string): string {
  return [
    `<g transform="translate(${x}, ${y})" opacity="0.58">`,
    `<path class="as-muted" fill="${escapeXml(color)}" d="M4.25 2.75h5.5c.41 0 .75.34.75.75v5.5a.75.75 0 0 1-1.5 0V5.31l-5.22 5.22a.75.75 0 0 1-1.06-1.06L7.94 4.25H4.25a.75.75 0 0 1 0-1.5z"/>`,
    '</g>',
  ].join('')
}

function renderSquircleFavicon(params: {
  x: number
  y: number
  size: number
  clipId: string
  href?: string
  monogram: string
  pillBg: string
  borderColor: string
  accentColor: string
  titleColor: string
}): { defs: string; body: string } {
  const { x, y, size, clipId, href, monogram, pillBg, borderColor, accentColor, titleColor } =
    params
  const pathD = buildSquirclePath(size)

  if (href) {
    return {
      defs: `<clipPath id="${clipId}"><path d="${pathD}"/></clipPath>`,
      body: [
        `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">`,
        `<path class="as-pill" d="${pathD}" fill="${escapeXml(pillBg)}"/>`,
        `<image href="${escapeXml(href)}" x="0" y="0" width="${size}" height="${size}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"/>`,
        `<path d="${pathD}" fill="none" stroke="${escapeXml(borderColor)}" stroke-width="0.75" opacity="0.65"/>`,
        '</g>',
      ].join(''),
    }
  }

  const fontSize = Math.max(9.5, Math.round(size * 0.5))
  const cx = size / 2
  const cy = size / 2 + fontSize * 0.34
  return {
    defs: '',
    body: [
      `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">`,
      `<path class="as-pill" d="${pathD}" fill="${escapeXml(pillBg)}" stroke="${escapeXml(borderColor)}" stroke-width="0.75"/>`,
      `<text class="as-accent" x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" text-anchor="middle" fill="${escapeXml(accentColor || titleColor)}" font-family="${FONT_DISPLAY}" font-size="${fontSize}" font-weight="600">${escapeXml(monogram)}</text>`,
      '</g>',
    ].join(''),
  }
}

function renderOgFallbackSurface(params: {
  x: number
  y: number
  w: number
  h: number
  idSuffix: string
  faviconHref?: string
  monogram: string
  domain: string
  siteName?: string
  showLabel?: boolean
  iconSize?: number
  pillBg: string
  borderColor: string
  accentColor: string
  titleColor: string
  mutedColor: string
}): { defs: string; body: string } {
  const {
    x,
    y,
    w,
    h,
    idSuffix,
    faviconHref,
    monogram,
    domain,
    siteName,
    showLabel = true,
    iconSize = 42,
    pillBg,
    borderColor,
    accentColor,
    titleColor,
    mutedColor,
  } = params
  const cx = x + w / 2
  const cy = y + h / 2
  const iconX = cx - iconSize / 2
  const iconY = showLabel ? cy - iconSize / 2 - 9 : cy - iconSize / 2
  const gradId = `wp-fb-grad-${idSuffix}`
  const iconClipId = `wp-fb-icon-${idSuffix}`

  const squircle = renderSquircleFavicon({
    x: iconX,
    y: iconY,
    size: iconSize,
    clipId: iconClipId,
    href: faviconHref,
    monogram,
    pillBg,
    borderColor,
    accentColor,
    titleColor,
  })

  const labelText = truncateByVisualWidth(siteName || domain, 28)

  return {
    defs: [
      `<linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">`,
      `<stop offset="0%" stop-color="${escapeXml(accentColor)}" stop-opacity="0.11"/>`,
      `<stop offset="55%" stop-color="${escapeXml(accentColor)}" stop-opacity="0.03"/>`,
      `<stop offset="100%" stop-color="${escapeXml(mutedColor)}" stop-opacity="0.07"/>`,
      '</linearGradient>',
      squircle.defs,
    ].join(''),
    body: [
      `<rect class="as-pill" x="${x}" y="${y}" width="${w}" height="${h}" fill="${escapeXml(pillBg)}"/>`,
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${gradId})"/>`,
      squircle.body,
      showLabel
        ? `<text class="as-muted" x="${cx.toFixed(1)}" y="${(iconY + iconSize + 20).toFixed(1)}" text-anchor="middle" fill="${escapeXml(mutedColor)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="600" letter-spacing="-0.12">${escapeXml(labelText)}</text>`
        : '',
    ].join(''),
  }
}

/**
 * Pure TypeScript Apple iMessage / Safari Rich Link Style OG Share Card Renderer.
 * - `layout: 'card'` (`495x346`, or compact `495x226` when no OG image is present)
 * - `layout: 'wide'` (`868x248` with `1.91:1` left OG preview, or compact `868x148` with `116x116` left tile when no OG image is present)
 */
export function renderWebProjectCard(
  data: WebProjectCardData,
  options: RenderWebProjectCardOptions = {}
): string {
  const resolved = resolveTheme(options.theme)
  const scheme = options.colorScheme ?? 'auto'
  const theme = scheme === 'dark' && resolved.darkTheme ? resolved.darkTheme : resolved.theme
  const darkTheme = scheme === 'auto' ? resolved.darkTheme : undefined
  const isAuto = Boolean(darkTheme)
  const allowExternal = options.allowExternalIcons ?? false

  const isWide = data.layout === 'wide'

  const idSuffix = deterministicIdSuffix(`${data.url}|${data.layout}|${resolved.name}`)
  const frameClipId = `wp-frame-${idSuffix}`
  const favClipId = `wp-fav-${idSuffix}`

  const ogHref = isSafeDataUri(data.ogImageDataUri)
    ? data.ogImageDataUri
    : allowExternal && isSafePreviewUrl(data.ogImageUrl)
      ? data.ogImageUrl
      : undefined

  const favHref = isSafeDataUri(data.faviconDataUri)
    ? data.faviconDataUri
    : allowExternal && isSafePreviewUrl(data.faviconUrl)
      ? data.faviconUrl
      : undefined

  const domain = data.domain || extractDisplayUrlPath(data.url)
  const monogram = (data.siteName || data.title || domain).trim().charAt(0).toUpperCase() || 'W'
  const titleText = data.title?.trim() || domain
  const descText = data.description?.trim() || ''
  const displayUrlPath = extractDisplayUrlPath(data.url)
  const ariaLabel = `${titleText} — ${domain}`

  const autoStyleSvg = isAuto ? buildAutoThemeStyle(theme, darkTheme) : ''

  if (isWide) {
    const cardW = WEB_WIDE_WIDTH

    // Compact Apple Rich Link card when no OG image is present (868x148 with compact 116x116 left square tile)
    if (!ogHref) {
      const cardH = WEB_WIDE_COMPACT_HEIGHT
      const pad = 16
      const tileSize = cardH - pad * 2 // 116x116
      const imgR = 12

      const fallback = renderOgFallbackSurface({
        x: pad,
        y: pad,
        w: tileSize,
        h: tileSize,
        idSuffix,
        faviconHref: favHref,
        monogram,
        domain,
        siteName: data.siteName,
        showLabel: false,
        iconSize: 48,
        pillBg: theme.pillBg,
        borderColor: theme.border,
        accentColor: theme.accent,
        titleColor: theme.title,
        mutedColor: theme.textMuted,
      })

      const colX = pad + tileSize + 22 // 154
      const metaLabel = truncateByVisualWidth(
        data.siteName && data.siteName.toLowerCase() !== domain.toLowerCase()
          ? `${data.siteName} · ${domain}`
          : domain,
        44
      )
      const cardTitle = truncateByVisualWidth(titleText, 38)
      const descLines = descText ? wrapTextLines(descText, 54, 2) : []
      const descSvg = descLines
        .map(
          (line, i) =>
            `<text class="as-muted" x="${colX}" y="${87 + i * 18}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="13" font-weight="400" letter-spacing="-0.1">${escapeXml(line)}</text>`
        )
        .join('')
      const footerUrlText = truncateByVisualWidth(displayUrlPath, 54)

      return [
        `<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}" viewBox="0 0 ${cardW} ${cardH}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
        `<title>${escapeXml(ariaLabel)}</title>`,
        autoStyleSvg,
        `<defs><clipPath id="${frameClipId}"><rect x="${pad}" y="${pad}" width="${tileSize}" height="${tileSize}" rx="${imgR}"/></clipPath>${fallback.defs}</defs>`,
        renderCardShellWithSize(theme, cardW, cardH, CARD_RADIUS),
        `<g clip-path="url(#${frameClipId})">${fallback.body}</g>`,
        `<rect x="${pad + 0.5}" y="${pad + 0.5}" width="${tileSize - 1}" height="${tileSize - 1}" rx="${imgR}" fill="none" stroke="rgba(128,128,128,0.18)" stroke-width="1"/>`,
        `<text class="as-muted" x="${colX}" y="34" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="12" font-weight="600" letter-spacing="-0.1">${escapeXml(metaLabel)}</text>`,
        renderExternalLinkArrow(cardW - 35, 22, theme.textMuted),
        `<text class="as-title" x="${colX}" y="62" fill="${escapeXml(theme.title)}" font-family="${FONT_DISPLAY}" font-size="18.5" font-weight="600" letter-spacing="-0.35">${escapeXml(cardTitle)}</text>`,
        descSvg,
        `<text class="as-muted" x="${colX}" y="129" fill="${escapeXml(theme.textMuted)}" opacity="0.76" font-family="${FONT_TEXT}" font-size="11.5" font-weight="400" letter-spacing="-0.05">${escapeXml(footerUrlText)}</text>`,
        '</svg>',
      ].join('')
    }

    // Horizontal 868x248 Apple Editorial OG Card (left 412x216 = exact 1.907:1 OG aspect ratio)
    const cardH = WEB_WIDE_HEIGHT
    const pad = 16
    const imgX = pad
    const imgY = pad
    const imgW = 412
    const imgH = cardH - pad * 2 // 216
    const imgR = 12

    const colX = imgX + imgW + 24 // 452
    const colW = cardW - colX - 24 // 392

    const favSize = 24
    const fav = renderSquircleFavicon({
      x: colX,
      y: 26,
      size: favSize,
      clipId: favClipId,
      href: favHref,
      monogram,
      pillBg: theme.pillBg,
      borderColor: theme.border,
      accentColor: theme.accent,
      titleColor: theme.title,
    })

    const metaLabel = truncateByVisualWidth(
      data.siteName && data.siteName.toLowerCase() !== domain.toLowerCase()
        ? `${data.siteName} · ${domain}`
        : domain,
      28
    )

    const titleLines = wrapTextLines(titleText, 21, 2)
    const titleStartY = 82
    const titleLineHeight = 25
    const titleSvg = titleLines
      .map(
        (line, i) =>
          `<text class="as-title" x="${colX}" y="${titleStartY + i * titleLineHeight}" fill="${escapeXml(theme.title)}" font-family="${FONT_DISPLAY}" font-size="19.5" font-weight="600" letter-spacing="-0.38">${escapeXml(line)}</text>`
      )
      .join('')

    const descStartY = titleStartY + titleLines.length * titleLineHeight + 6
    const maxDescLines = titleLines.length > 1 ? 2 : 3
    const descLines = descText ? wrapTextLines(descText, 31, maxDescLines) : []
    const descSvg = descLines
      .map(
        (line, i) =>
          `<text class="as-muted" x="${colX}" y="${descStartY + i * 19}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="13" font-weight="400" letter-spacing="-0.1">${escapeXml(line)}</text>`
      )
      .join('')

    const footerLineY = 198
    const footerUrlY = 220
    const footerUrlText = truncateByVisualWidth(displayUrlPath, 34)

    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}" viewBox="0 0 ${cardW} ${cardH}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
      `<title>${escapeXml(ariaLabel)}</title>`,
      autoStyleSvg,
      `<defs><clipPath id="${frameClipId}"><rect x="${imgX}" y="${imgY}" width="${imgW}" height="${imgH}" rx="${imgR}"/></clipPath>${fav.defs}</defs>`,
      renderCardShellWithSize(theme, cardW, cardH, CARD_RADIUS),
      `<g clip-path="url(#${frameClipId})">`,
      `<image href="${escapeXml(ogHref)}" x="${imgX}" y="${imgY}" width="${imgW}" height="${imgH}" preserveAspectRatio="xMidYMid slice"/>`,
      '</g>',
      `<rect x="${imgX + 0.5}" y="${imgY + 0.5}" width="${imgW - 1}" height="${imgH - 1}" rx="${imgR}" fill="none" stroke="rgba(128,128,128,0.18)" stroke-width="1"/>`,
      fav.body,
      `<text class="as-muted" x="${colX + favSize + 9}" y="42.5" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="12.5" font-weight="600" letter-spacing="-0.1">${escapeXml(metaLabel)}</text>`,
      renderExternalLinkArrow(cardW - 35, 31, theme.textMuted),
      titleSvg,
      descSvg,
      `<line class="as-line" x1="${colX}" y1="${footerLineY}" x2="${colX + colW}" y2="${footerLineY}" stroke="${escapeXml(theme.border)}" stroke-width="0.75"/>`,
      `<text class="as-muted" x="${colX}" y="${footerUrlY}" fill="${escapeXml(theme.textMuted)}" opacity="0.82" font-family="${FONT_TEXT}" font-size="11.5" font-weight="400" letter-spacing="-0.05">${escapeXml(footerUrlText)}</text>`,
      '</svg>',
    ].join('')
  }

  // Vertical Apple iMessage / Safari Rich Link OG Card (495x346 with OG image, or compact 495x226 without)
  const cardW = WEB_CARD_WIDTH
  const cardH = ogHref ? WEB_CARD_HEIGHT : WEB_CARD_COMPACT_HEIGHT
  const pad = 14
  const imgX = pad
  const imgY = pad
  const imgW = cardW - pad * 2 // 467
  const imgH = ogHref ? 224 : 104
  const imgR = 12

  const fallback = ogHref
    ? { defs: '', body: '' }
    : renderOgFallbackSurface({
        x: imgX,
        y: imgY,
        w: imgW,
        h: imgH,
        idSuffix,
        faviconHref: favHref,
        monogram,
        domain,
        siteName: data.siteName,
        showLabel: Boolean(
          data.siteName && data.siteName.trim().toLowerCase() !== titleText.toLowerCase()
        ),
        iconSize: 40,
        pillBg: theme.pillBg,
        borderColor: theme.border,
        accentColor: theme.accent,
        titleColor: theme.title,
        mutedColor: theme.textMuted,
      })

  const metaX = 20
  const favSize = 18
  const favY = imgY + imgH + 12
  const fav = renderSquircleFavicon({
    x: metaX,
    y: favY,
    size: favSize,
    clipId: favClipId,
    href: favHref,
    monogram,
    pillBg: theme.pillBg,
    borderColor: theme.border,
    accentColor: theme.accent,
    titleColor: theme.title,
  })

  const domainLabel = truncateByVisualWidth(domain, 30)
  const cardTitle = truncateByVisualWidth(titleText, 30)
  const descLines = descText ? wrapTextLines(descText, 36, 2) : []

  const descSvg = descLines
    .map(
      (line, i) =>
        `<text class="as-muted" x="${metaX}" y="${favY + 58 + i * 17}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="12.5" font-weight="400" letter-spacing="-0.1">${escapeXml(line)}</text>`
    )
    .join('')

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}" viewBox="0 0 ${cardW} ${cardH}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
    `<title>${escapeXml(ariaLabel)}</title>`,
    autoStyleSvg,
    `<defs><clipPath id="${frameClipId}"><rect x="${imgX}" y="${imgY}" width="${imgW}" height="${imgH}" rx="${imgR}"/></clipPath>${fallback.defs}${fav.defs}</defs>`,
    renderCardShellWithSize(theme, cardW, cardH, CARD_RADIUS),
    `<g clip-path="url(#${frameClipId})">`,
    ogHref
      ? `<image href="${escapeXml(ogHref)}" x="${imgX}" y="${imgY}" width="${imgW}" height="${imgH}" preserveAspectRatio="xMidYMid slice"/>`
      : fallback.body,
    '</g>',
    `<rect x="${imgX + 0.5}" y="${imgY + 0.5}" width="${imgW - 1}" height="${imgH - 1}" rx="${imgR}" fill="none" stroke="rgba(128,128,128,0.18)" stroke-width="1"/>`,
    fav.body,
    `<text class="as-muted" x="${metaX + favSize + 7}" y="${favY + 13}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="600" letter-spacing="-0.08">${escapeXml(domainLabel)}</text>`,
    renderExternalLinkArrow(cardW - 32, favY + 2, theme.textMuted),
    `<text class="as-title" x="${metaX}" y="${favY + 38}" fill="${escapeXml(theme.title)}" font-family="${FONT_DISPLAY}" font-size="15.5" font-weight="600" letter-spacing="-0.3">${escapeXml(cardTitle)}</text>`,
    descSvg,
    '</svg>',
  ].join('')
}
