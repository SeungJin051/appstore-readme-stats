import type { TechStackData } from '@/services/profile/schema'
import { escapeXml, measureVisualWidth, truncateByVisualWidth } from '@/shared/xml'
import { resolveTheme, type ThemeName } from '@/themes'
import {
  buildAutoThemeStyle,
  CARD_HEIGHT,
  CARD_WIDTH,
  FONT_DISPLAY,
  FONT_TEXT,
  renderCardShell,
} from './squircle'
import { getTechBrandColor, renderTechLogoSvg } from './techIcons'

export interface RenderTechStackOptions {
  theme?: ThemeName | string
  colorScheme?: 'auto' | 'light' | 'dark'
}

interface GlassPillItem {
  rawName: string
  label: string
  width: number
  isOverflow?: boolean
}

function computeGlassBadgeWidth(label: string, withIcon: boolean, fontSize: number): number {
  const units = measureVisualWidth(label)
  const textPx = Math.ceil(units * (fontSize * 0.98))
  return Math.max(withIcon ? 62 : 44, textPx + (withIcon ? 36 : 22))
}

function buildGlassStyleCss(isAuto: boolean, isDark: boolean): string {
  if (isAuto) {
    return [
      '<style>',
      '.as-glass-base{fill:rgba(255,255,255,0.68)}',
      '.as-glass-tint{fill-opacity:0.10;stroke-opacity:0.32}',
      '.as-glass-neutral-border{stroke:rgba(29,29,31,0.14)}',
      '.as-glass-specular{stroke:rgba(255,255,255,0.92)}',
      '.as-glass-sheen{fill:url(#glass-sheen-light)}',
      '@media (prefers-color-scheme:dark){',
      '.as-glass-base{fill:rgba(255,255,255,0.06)}',
      '.as-glass-tint{fill-opacity:0.16;stroke-opacity:0.42}',
      '.as-glass-neutral-border{stroke:rgba(255,255,255,0.20)}',
      '.as-glass-specular{stroke:rgba(255,255,255,0.34)}',
      '.as-glass-sheen{fill:url(#glass-sheen-dark)}',
      '}',
      '</style>',
    ].join('')
  }

  if (isDark) {
    return [
      '<style>',
      '.as-glass-base{fill:rgba(255,255,255,0.06)}',
      '.as-glass-tint{fill-opacity:0.16;stroke-opacity:0.42}',
      '.as-glass-neutral-border{stroke:rgba(255,255,255,0.20)}',
      '.as-glass-specular{stroke:rgba(255,255,255,0.34)}',
      '.as-glass-sheen{fill:url(#glass-sheen-dark)}',
      '</style>',
    ].join('')
  }

  return [
    '<style>',
    '.as-glass-base{fill:rgba(255,255,255,0.68)}',
    '.as-glass-tint{fill-opacity:0.10;stroke-opacity:0.32}',
    '.as-glass-neutral-border{stroke:rgba(29,29,31,0.14)}',
    '.as-glass-specular{stroke:rgba(255,255,255,0.92)}',
    '.as-glass-sheen{fill:url(#glass-sheen-light)}',
    '</style>',
  ].join('')
}

function buildGlassDefs(): string {
  return [
    '<defs>',
    '<linearGradient id="glass-sheen-light" x1="0" y1="0" x2="0" y2="1">',
    '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>',
    '<stop offset="52%" stop-color="#ffffff" stop-opacity="0.06"/>',
    '<stop offset="100%" stop-color="#000000" stop-opacity="0.03"/>',
    '</linearGradient>',
    '<linearGradient id="glass-sheen-dark" x1="0" y1="0" x2="0" y2="1">',
    '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.20"/>',
    '<stop offset="50%" stop-color="#ffffff" stop-opacity="0.02"/>',
    '<stop offset="100%" stop-color="#000000" stop-opacity="0.14"/>',
    '</linearGradient>',
    '</defs>',
  ].join('')
}

function renderGlassStackBadge(params: {
  x: number
  y: number
  width: number
  height: number
  rawName: string
  label: string
  fontSize: number
  textPrimary: string
  textMuted: string
  appearance: 'light' | 'dark'
  isOverflow?: boolean
}): string {
  const {
    x,
    y,
    width,
    height,
    rawName,
    label,
    fontSize,
    textPrimary,
    textMuted,
    appearance,
    isOverflow,
  } = params
  const rx = Math.round(height / 2)
  const iconSize = 13
  const textY = y + Math.round(height * 0.65)
  const topLineX1 = x + rx
  const topLineX2 = x + width - rx

  const brandColor = isOverflow ? undefined : getTechBrandColor(rawName, appearance)
  const iconSvg = isOverflow
    ? ''
    : renderTechLogoSvg(
        rawName,
        x + 9,
        y + (height - iconSize) / 2,
        iconSize,
        textPrimary,
        appearance
      )
  const textX = isOverflow ? x + width / 2 : x + 26.5
  const anchor = isOverflow ? ' text-anchor="middle"' : ''
  const textClass = isOverflow ? 'as-muted' : 'as-primary'
  const textFill = isOverflow ? textMuted : textPrimary

  // Tinted Liquid Glass layer when the stack has a real brand color, neutral frosted glass otherwise
  const glassTintLayer = brandColor
    ? `<rect class="as-glass-tint" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${width.toFixed(1)}" height="${height}" rx="${rx}" fill="${escapeXml(brandColor)}" stroke="${escapeXml(brandColor)}" stroke-width="0.95"/>`
    : `<rect class="as-glass-neutral-border" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${width.toFixed(1)}" height="${height}" rx="${rx}" fill="none" stroke-width="0.9"/>`

  return [
    `<rect class="as-glass-base" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${width.toFixed(1)}" height="${height}" rx="${rx}"/>`,
    glassTintLayer,
    `<rect class="as-glass-sheen" x="${(x + 0.5).toFixed(1)}" y="${(y + 0.5).toFixed(1)}" width="${(width - 1).toFixed(1)}" height="${height - 1}" rx="${rx - 0.5}"/>`,
    topLineX2 > topLineX1
      ? `<line class="as-glass-specular" x1="${topLineX1.toFixed(1)}" y1="${(y + 0.9).toFixed(1)}" x2="${topLineX2.toFixed(1)}" y2="${(y + 0.9).toFixed(1)}" stroke-width="0.85" stroke-linecap="round"/>`
      : '',
    iconSvg,
    `<text class="${textClass}" x="${textX.toFixed(1)}" y="${textY}"${anchor} fill="${escapeXml(textFill)}" font-family="${FONT_TEXT}" font-size="${fontSize}" font-weight="600" letter-spacing="-0.12">${escapeXml(label)}</text>`,
  ].join('')
}

/**
 * Pure TypeScript Apple Liquid Glass Tech Stack SVG card (`495x195`).
 * Renders inline vector stack logos in official brand colors inside brand-tinted frosted glass badges.
 */
export function renderTechStackCard(
  data: TechStackData,
  options: RenderTechStackOptions = {}
): string {
  const resolved = resolveTheme(options.theme)
  const scheme = options.colorScheme ?? 'auto'
  const theme = scheme === 'dark' && resolved.darkTheme ? resolved.darkTheme : resolved.theme
  const darkTheme = scheme === 'auto' ? resolved.darkTheme : undefined
  const isAuto = Boolean(darkTheme)
  const isDarkStatic = !isAuto && theme.title === '#ffffff'
  const appearance: 'light' | 'dark' = isDarkStatic ? 'dark' : 'light'

  const rawTitle = data.title?.trim() || 'Tech Stack'
  const rawSubtitle =
    data.subtitle?.trim() ||
    `${data.totalItems} ${data.totalItems === 1 ? 'Technology' : 'Technologies'}`
  const titleText = truncateByVisualWidth(rawTitle, 18)
  const subtitleText = truncateByVisualWidth(rawSubtitle, 22)

  const hasGroupedRows =
    data.groups.length > 1 || (data.groups.length === 1 && Boolean(data.groups[0]?.label))

  const bodyParts: string[] = []

  if (hasGroupedRows) {
    const groups = data.groups.slice(0, 3)
    const areaTop = 72
    const areaBottom = 184
    const rowStep = (areaBottom - areaTop) / groups.length
    const pillH = 26
    const fontSize = 11.5
    const pillsStartX = 104
    const maxX = CARD_WIDTH - 24
    const gap = 7

    groups.forEach((group, rowIdx) => {
      const centerY = areaTop + rowStep * (rowIdx + 0.5)
      const pillY = Math.round(centerY - pillH / 2)

      if (rowIdx > 0) {
        const divY = Math.round(areaTop + rowStep * rowIdx)
        bodyParts.push(
          `<line class="as-line" x1="24" y1="${divY}" x2="${CARD_WIDTH - 24}" y2="${divY}" stroke="${escapeXml(theme.border)}" stroke-width="1" stroke-opacity="0.45"/>`
        )
      }

      const groupLabel = truncateByVisualWidth(group.label || `Group ${rowIdx + 1}`, 10)
      bodyParts.push(
        `<text class="as-muted" x="24" y="${Math.round(centerY + 4)}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="400" letter-spacing="-0.08">${escapeXml(groupLabel)}</text>`
      )

      let cursorX = pillsStartX
      for (let i = 0; i < group.items.length; i++) {
        const rawName = group.items[i] ?? ''
        const label = truncateByVisualWidth(rawName, 14)
        const w = computeGlassBadgeWidth(label, true, fontSize)
        const remaining = group.items.length - i
        const overflowReserve = remaining > 1 ? 46 : 0

        if (cursorX + w + overflowReserve > maxX && i > 0) {
          const overflowLabel = `+${remaining}`
          const overflowW = computeGlassBadgeWidth(overflowLabel, false, fontSize)
          if (cursorX + overflowW <= maxX + 2) {
            bodyParts.push(
              renderGlassStackBadge({
                x: cursorX,
                y: pillY,
                width: overflowW,
                height: pillH,
                rawName: overflowLabel,
                label: overflowLabel,
                fontSize,
                textPrimary: theme.textPrimary,
                textMuted: theme.textMuted,
                appearance,
                isOverflow: true,
              })
            )
          }
          break
        }

        const clampedW = Math.min(w, maxX - cursorX)
        bodyParts.push(
          renderGlassStackBadge({
            x: cursorX,
            y: pillY,
            width: clampedW,
            height: pillH,
            rawName,
            label,
            fontSize,
            textPrimary: theme.textPrimary,
            textMuted: theme.textMuted,
            appearance,
          })
        )
        cursorX += clampedW + gap
      }
    })
  } else {
    const allItems = data.groups.flatMap(g => g.items)
    const maxRows = 3
    const pillH = 28
    const fontSize = 12
    const gapX = 8
    const gapY = 9
    const startX = 24
    const maxX = CARD_WIDTH - 24

    const rows: GlassPillItem[][] = [[]]
    let rowWidth = 0
    let renderedCount = 0

    for (let i = 0; i < allItems.length; i++) {
      const rawName = allItems[i] ?? ''
      const label = truncateByVisualWidth(rawName, 15)
      const w = computeGlassBadgeWidth(label, true, fontSize)
      const currentRow = rows[rows.length - 1]
      if (!currentRow) break

      const nextX = currentRow.length === 0 ? startX + w : startX + rowWidth + gapX + w
      const isLastRow = rows.length === maxRows
      const hasMoreAfter = i < allItems.length - 1
      const reserve = isLastRow && hasMoreAfter ? 48 : 0

      if (nextX + reserve <= maxX) {
        currentRow.push({ rawName, label, width: w })
        rowWidth = currentRow.length === 1 ? w : rowWidth + gapX + w
        renderedCount += 1
      } else if (rows.length < maxRows) {
        rows.push([{ rawName, label, width: w }])
        rowWidth = w
        renderedCount += 1
      } else {
        const overflowCount = allItems.length - renderedCount
        if (overflowCount > 0) {
          const overflowLabel = `+${overflowCount}`
          const overflowW = computeGlassBadgeWidth(overflowLabel, false, fontSize)
          if (startX + rowWidth + gapX + overflowW <= maxX + 2) {
            currentRow.push({
              rawName: overflowLabel,
              label: overflowLabel,
              width: overflowW,
              isOverflow: true,
            })
          }
        }
        break
      }
    }

    const totalH = rows.length * pillH + Math.max(0, rows.length - 1) * gapY
    const startY = Math.round(70 + (112 - totalH) / 2)

    rows.forEach((row, rowIdx) => {
      let cursorX = startX
      const y = startY + rowIdx * (pillH + gapY)
      for (const item of row) {
        bodyParts.push(
          renderGlassStackBadge({
            x: cursorX,
            y,
            width: item.width,
            height: pillH,
            rawName: item.rawName,
            label: item.label,
            fontSize,
            textPrimary: theme.textPrimary,
            textMuted: theme.textMuted,
            appearance,
            isOverflow: item.isOverflow,
          })
        )
        cursorX += item.width + gapX
      }
    })
  }

  const autoStyleSvg = isAuto ? buildAutoThemeStyle(theme, darkTheme) : ''
  const glassStyleSvg = buildGlassStyleCss(isAuto, isDarkStatic)
  const ariaLabel = `${rawTitle} — ${rawSubtitle}`

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
    `<title>${escapeXml(ariaLabel)}</title>`,
    autoStyleSvg,
    glassStyleSvg,
    buildGlassDefs(),
    renderCardShell(theme),
    `<text class="as-muted" x="24" y="29" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">Tech Specs</text>`,
    `<text class="as-title" x="24" y="54" fill="${escapeXml(theme.title)}" font-family="${FONT_DISPLAY}" font-size="20" font-weight="600" letter-spacing="-0.37">${escapeXml(titleText)}</text>`,
    `<text class="as-muted" x="${CARD_WIDTH - 24}" y="54" text-anchor="end" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="400" letter-spacing="-0.08">${escapeXml(subtitleText)}</text>`,
    `<line class="as-line" x1="24" y1="68" x2="${CARD_WIDTH - 24}" y2="68" stroke="${escapeXml(theme.border)}" stroke-width="1"/>`,
    bodyParts.join(''),
    '</svg>',
  ].join('')
}
