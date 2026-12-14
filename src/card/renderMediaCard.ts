import type { MediaCardData, MediaSlide } from '@/services/media/schema'
import { escapeXml, truncateByVisualWidth } from '@/shared/xml'
import { resolveTheme, type ThemeName } from '@/themes'
import {
  buildAutoThemeStyle,
  CARD_RADIUS,
  CARD_WIDTH,
  FONT_DISPLAY,
  FONT_TEXT,
  HEADER_WIDTH,
  renderCardShellWithSize,
} from './squircle'

export const MEDIA_CARD_WIDTH = CARD_WIDTH // 495 (2-column bento slot)
export const MEDIA_CARD_HEIGHT = 310
export const MEDIA_WIDE_WIDTH = HEADER_WIDTH // 868 (100% full width matching Profile Header)
export const MEDIA_WIDE_HEIGHT = 380
export const MEDIA_WIDE_MIN_PHOTO_HEIGHT = 180
export const MEDIA_WIDE_MAX_PHOTO_HEIGHT = 1120

export interface RenderMediaCardOptions {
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

function splitDescriptionLines(text: string, maxUnitsPerLine: number): [string, string?] {
  const trimmed = text.trim()
  if (!trimmed) return ['']
  const first = truncateByVisualWidth(trimmed, maxUnitsPerLine)
  if (first === trimmed) {
    return [first]
  }
  const cleanFirst = first.endsWith('…') ? first.slice(0, -1) : first
  const lastSpace = cleanFirst.lastIndexOf(' ')
  const cutIndex = lastSpace > cleanFirst.length * 0.55 ? lastSpace : cleanFirst.length
  const line1 = trimmed.slice(0, cutIndex).trim()
  const rest = trimmed.slice(cutIndex).trim()
  const line2 = rest ? truncateByVisualWidth(rest, maxUnitsPerLine) : undefined
  return [line1, line2]
}

function buildCarouselCss(slideCount: number, intervalSec: number): string {
  if (slideCount <= 1) return ''
  const totalSec = slideCount * intervalSec
  const slotPct = 100 / slideCount
  const fadePct = Math.min(4.5, slotPct * 0.16)
  const holdEndPct = Math.max(fadePct, slotPct - fadePct)

  const keyframes = [
    `@keyframes as-slide-cycle{`,
    `0%{opacity:0}`,
    `${fadePct.toFixed(2)}%{opacity:1}`,
    `${holdEndPct.toFixed(2)}%{opacity:1}`,
    `${slotPct.toFixed(2)}%{opacity:0}`,
    `100%{opacity:0}`,
    `}`,
    `@keyframes as-dot-cycle{`,
    `0%{opacity:0.28}`,
    `${fadePct.toFixed(2)}%{opacity:1}`,
    `${holdEndPct.toFixed(2)}%{opacity:1}`,
    `${slotPct.toFixed(2)}%{opacity:0.28}`,
    `100%{opacity:0.28}`,
    `}`,
  ].join('')

  const slideRules: string[] = []
  const fadeSec = (fadePct * totalSec) / 100
  for (let i = 0; i < slideCount; i++) {
    const syncedDelay =
      i === 0 ? `-${fadeSec.toFixed(2)}s` : `${(i * intervalSec - fadeSec).toFixed(2)}s`
    slideRules.push(
      `.as-slide-${i}{opacity:0;animation:as-slide-cycle ${totalSec}s infinite;animation-delay:${syncedDelay}}`,
      `.as-dot-${i}{opacity:0.28;animation:as-dot-cycle ${totalSec}s infinite;animation-delay:${syncedDelay}}`
    )
  }

  return `<style>${keyframes}${slideRules.join('')}</style>`
}

function renderPhotoPlaceholder(
  x: number,
  y: number,
  w: number,
  h: number,
  pillBg: string,
  muted: string,
  label: string
): string {
  const cx = x + w / 2
  const cy = y + h / 2
  return [
    `<rect class="as-pill" x="${x}" y="${y}" width="${w}" height="${h}" fill="${escapeXml(pillBg)}"/>`,
    `<g transform="translate(${(cx - 18).toFixed(1)}, ${(cy - 26).toFixed(1)}) scale(1.5)">`,
    `<path class="as-muted" fill="${escapeXml(muted)}" opacity="0.45" d="M4 5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H4zm0 2h16v6.5l-3.8-3.8a1 1 0 0 0-1.4 0L11 13.5l-2.3-2.3a1 1 0 0 0-1.4 0L4 14.5V7zm4.5 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>`,
    '</g>',
    `<text class="as-muted" x="${cx.toFixed(1)}" y="${(cy + 24).toFixed(1)}" text-anchor="middle" fill="${escapeXml(muted)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="400">${escapeXml(truncateByVisualWidth(label, 28))}</text>`,
  ].join('')
}

function renderSlideCaption(params: {
  slide: MediaSlide
  index: number
  isCarousel: boolean
  captionX: number
  captionTopY: number
  maxUnits: number
  titleColor: string
  mutedColor: string
}): string {
  const { slide, index, isCarousel, captionX, captionTopY, maxUnits, titleColor, mutedColor } =
    params
  const hasTitle = Boolean(slide.title?.trim())
  const hasDesc = Boolean(slide.description?.trim())
  const clsAttr = isCarousel ? ` class="as-slide-${index}"` : ''

  if (!hasTitle && !hasDesc) {
    return ''
  }

  const parts: string[] = []
  if (hasTitle && hasDesc) {
    const titleStr = truncateByVisualWidth(slide.title!.trim(), maxUnits)
    const descStr = truncateByVisualWidth(slide.description!.trim(), maxUnits + 6)
    parts.push(
      `<text class="as-title" x="${captionX}" y="${captionTopY + 18}" fill="${escapeXml(titleColor)}" font-family="${FONT_DISPLAY}" font-size="14.5" font-weight="600" letter-spacing="-0.25">${escapeXml(titleStr)}</text>`,
      `<text class="as-muted" x="${captionX}" y="${captionTopY + 38}" fill="${escapeXml(mutedColor)}" font-family="${FONT_TEXT}" font-size="12.5" font-weight="400" letter-spacing="-0.1">${escapeXml(descStr)}</text>`
    )
  } else if (hasTitle) {
    const titleStr = truncateByVisualWidth(slide.title!.trim(), maxUnits)
    parts.push(
      `<text class="as-title" x="${captionX}" y="${captionTopY + 29}" fill="${escapeXml(titleColor)}" font-family="${FONT_DISPLAY}" font-size="14.5" font-weight="600" letter-spacing="-0.25">${escapeXml(titleStr)}</text>`
    )
  } else if (hasDesc) {
    const [line1, line2] = splitDescriptionLines(slide.description!.trim(), maxUnits + 4)
    if (line2) {
      parts.push(
        `<text class="as-primary" x="${captionX}" y="${captionTopY + 18}" fill="${escapeXml(titleColor)}" font-family="${FONT_TEXT}" font-size="12.5" font-weight="400" letter-spacing="-0.1">${escapeXml(line1)}</text>`,
        `<text class="as-muted" x="${captionX}" y="${captionTopY + 37}" fill="${escapeXml(mutedColor)}" font-family="${FONT_TEXT}" font-size="12" font-weight="400" letter-spacing="-0.1">${escapeXml(line2)}</text>`
      )
    } else {
      parts.push(
        `<text class="as-primary" x="${captionX}" y="${captionTopY + 28}" fill="${escapeXml(titleColor)}" font-family="${FONT_TEXT}" font-size="13" font-weight="400" letter-spacing="-0.1">${escapeXml(line1)}</text>`
      )
    }
  }

  return `<g${clsAttr}>${parts.join('')}</g>`
}

/**
 * Pure TypeScript Apple Photo & Pure-CSS Auto-Carousel SVG Card.
 * - `layout: 'card'` (`495x310`): Standard 2-column Bento card footprint
 * - `layout: 'wide'` (`868x380`): Full-width 100% showcase matching Profile Header width
 * - 1 slide: Standalone framed photo with title & description underneath
 * - 2–4 slides: Pure-CSS `@keyframes` crossfade carousel with glass `1/N` counter, synced captions, and pagination dots
 */
export function renderMediaCard(data: MediaCardData, options: RenderMediaCardOptions = {}): string {
  const resolved = resolveTheme(options.theme)
  const scheme = options.colorScheme ?? 'auto'
  const theme = scheme === 'dark' && resolved.darkTheme ? resolved.darkTheme : resolved.theme
  const darkTheme = scheme === 'auto' ? resolved.darkTheme : undefined
  const isAuto = Boolean(darkTheme)
  const allowExternal = options.allowExternalIcons ?? false

  const slides = data.slides.slice(0, 4)
  const isCarousel = slides.length > 1
  const isWide = data.layout === 'wide'
  const hasAnyCaption = slides.some(s => Boolean(s.title?.trim() || s.description?.trim()))

  const cardW = isWide ? MEDIA_WIDE_WIDTH : MEDIA_CARD_WIDTH
  const pad = isWide ? 16 : 14
  const photoX = pad
  const photoY = pad
  const photoW = cardW - pad * 2
  const captionAreaH = hasAnyCaption || isCarousel ? 58 : 0

  const primarySizedSlide = slides.find(
    s =>
      typeof s.imageWidth === 'number' &&
      s.imageWidth > 0 &&
      typeof s.imageHeight === 'number' &&
      s.imageHeight > 0
  )

  let photoH: number
  let cardH: number
  if (isWide && primarySizedSlide) {
    const naturalH = Math.round(
      photoW * (primarySizedSlide.imageHeight! / primarySizedSlide.imageWidth!)
    )
    photoH = Math.min(MEDIA_WIDE_MAX_PHOTO_HEIGHT, Math.max(MEDIA_WIDE_MIN_PHOTO_HEIGHT, naturalH))
    cardH = pad * 2 + photoH + captionAreaH
  } else {
    cardH = isWide ? MEDIA_WIDE_HEIGHT : MEDIA_CARD_HEIGHT
    photoH = cardH - pad * 2 - captionAreaH
  }

  const photoRadius = 12
  const captionTopY = photoY + photoH + 10
  const captionX = pad + 6

  const captionPixelBudget = photoW - (isCarousel ? 76 : 12)
  const captionMaxUnits = Math.max(20, Math.floor(captionPixelBudget / 12.2))

  const slideImagesSvg = slides
    .map((slide, idx) => {
      const href = isSafeDataUri(slide.imageDataUri)
        ? slide.imageDataUri
        : allowExternal && isSafePreviewUrl(slide.src)
          ? slide.src
          : undefined

      const clsAttr = isCarousel ? ` class="as-slide-${idx}"` : ''
      const content = href
        ? `<image href="${escapeXml(href)}" x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" preserveAspectRatio="xMidYMid slice"/>`
        : renderPhotoPlaceholder(
            photoX,
            photoY,
            photoW,
            photoH,
            theme.pillBg,
            theme.textMuted,
            slide.title || slide.description || 'Photo'
          )

      const counterSvg = isCarousel
        ? [
            `<rect x="${photoX + photoW - 46}" y="${photoY + 10}" width="36" height="20" rx="10" fill="rgba(18,18,20,0.52)" stroke="rgba(255,255,255,0.22)" stroke-width="0.75"/>`,
            `<text x="${photoX + photoW - 28}" y="${photoY + 23.5}" text-anchor="middle" fill="#ffffff" font-family="${FONT_TEXT}" font-size="10.5" font-weight="600">${idx + 1}/${slides.length}</text>`,
          ].join('')
        : ''

      return `<g${clsAttr}>${content}${counterSvg}</g>`
    })
    .join('')

  const captionsSvg = slides
    .map((slide, idx) =>
      renderSlideCaption({
        slide,
        index: idx,
        isCarousel,
        captionX,
        captionTopY,
        maxUnits: captionMaxUnits,
        titleColor: theme.title,
        mutedColor: theme.textMuted,
      })
    )
    .join('')

  let dotsSvg = ''
  if (isCarousel) {
    const dotSpacing = 12
    const totalDotsW = (slides.length - 1) * dotSpacing
    const startX = cardW - pad - 10 - totalDotsW
    const dotY = captionTopY + 26
    dotsSvg = slides
      .map(
        (_, idx) =>
          `<circle class="as-primary as-dot-${idx}" cx="${(startX + idx * dotSpacing).toFixed(1)}" cy="${dotY}" r="3" fill="${escapeXml(theme.textPrimary)}"/>`
      )
      .join('')
  }

  const autoStyleSvg = isAuto ? buildAutoThemeStyle(theme, darkTheme) : ''
  const carouselStyleSvg = buildCarouselCss(slides.length, data.intervalSec || 4)
  const ariaLabel = data.title?.trim() || slides[0]?.title?.trim() || 'Photo Showcase'

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}" viewBox="0 0 ${cardW} ${cardH}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
    `<title>${escapeXml(ariaLabel)}</title>`,
    autoStyleSvg,
    carouselStyleSvg,
    `<defs><clipPath id="media-frame"><rect x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" rx="${photoRadius}"/></clipPath></defs>`,
    renderCardShellWithSize(theme, cardW, cardH, CARD_RADIUS),
    `<g clip-path="url(#media-frame)">${slideImagesSvg}</g>`,
    `<rect x="${photoX + 0.5}" y="${photoY + 0.5}" width="${photoW - 1}" height="${photoH - 1}" rx="${photoRadius}" fill="none" stroke="rgba(128,128,128,0.18)" stroke-width="1"/>`,
    captionsSvg,
    dotsSvg,
    '</svg>',
  ].join('')
}
