import { escapeXml, getFirstGrapheme } from '@/shared/xml'
import { THEMES, type CardTheme } from '@/themes'

export const CARD_WIDTH = 495
export const CARD_HEIGHT = 195
/** Wide Apple Editorial Profile Header dimensions (aligns cleanly with two 430px cards side-by-side) */
export const HEADER_WIDTH = 868
export const HEADER_HEIGHT = 136
/** Store utility card corner radius ({rounded.lg}) */
export const CARD_RADIUS = 18

export const FONT_DISPLAY =
  "'SF Pro Display', system-ui, -apple-system, BlinkMacSystemFont, 'Inter', sans-serif"
export const FONT_TEXT =
  "'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'Inter', sans-serif"

// Flat solid Apple palette fills for fallback initials (zero decorative gradients)
const FALLBACK_COLORS: ReadonlyArray<{ bg: string; fg: string }> = [
  { bg: '#1d1d1f', fg: '#ffffff' },
  { bg: '#0066cc', fg: '#ffffff' },
  { bg: '#272729', fg: '#ffffff' },
  { bg: '#333333', fg: '#ffffff' },
  { bg: '#f5f5f7', fg: '#1d1d1f' },
]

function roundCoord(value: number): string {
  return String(Math.round(value * 100) / 100)
}

/**
 * Generates an Apple HIG continuous-curvature squircle SVG path for a square of `size x size`.
 */
export function buildSquirclePath(size: number): string {
  const s = size
  const flat = s * 0.28
  const far = s - flat
  const c1 = s * 0.095
  const c2 = s - c1

  return [
    `M ${roundCoord(flat)},0`,
    `L ${roundCoord(far)},0`,
    `C ${roundCoord(c2)},0 ${roundCoord(s)},${roundCoord(c1)} ${roundCoord(s)},${roundCoord(flat)}`,
    `L ${roundCoord(s)},${roundCoord(far)}`,
    `C ${roundCoord(s)},${roundCoord(c2)} ${roundCoord(c2)},${roundCoord(s)} ${roundCoord(far)},${roundCoord(s)}`,
    `L ${roundCoord(flat)},${roundCoord(s)}`,
    `C ${roundCoord(c1)},${roundCoord(s)} 0,${roundCoord(c2)} 0,${roundCoord(far)}`,
    `L 0,${roundCoord(flat)}`,
    `C 0,${roundCoord(c1)} ${roundCoord(c1)},0 ${roundCoord(flat)},0`,
    'Z',
  ].join(' ')
}

export function buildSquircleClipDef(size: number): string {
  const d = buildSquirclePath(size)
  return `<clipPath id="squircle-${size}"><path d="${d}"/></clipPath>`
}

/**
 * Emits responsive light/dark CSS rules for adaptive themes (`auto` and `transparent`).
 * Uses class selectors (not CSS var() attributes) for universal Safari/Chrome/Firefox standalone SVG support.
 */
export function buildAutoThemeStyle(
  light: CardTheme = THEMES['apple-light'],
  dark: CardTheme = THEMES['github-dark']
): string {
  return [
    '<style>',
    `.as-shell{fill:${light.bg};stroke:${light.border}}`,
    `.as-line{stroke:${light.border}}`,
    `.as-title{fill:${light.title}}`,
    `.as-primary{fill:${light.textPrimary}}`,
    `.as-muted{fill:${light.textMuted}}`,
    `.as-accent{fill:${light.accent}}`,
    `.as-star{fill:${light.star}}`,
    `.as-pill{fill:${light.pillBg};stroke:${light.border}}`,
    '@media (prefers-color-scheme:dark){',
    `.as-shell{fill:${dark.bg};stroke:${dark.border}}`,
    `.as-line{stroke:${dark.border}}`,
    `.as-title{fill:${dark.title}}`,
    `.as-primary{fill:${dark.textPrimary}}`,
    `.as-muted{fill:${dark.textMuted}}`,
    `.as-accent{fill:${dark.accent}}`,
    `.as-star{fill:${dark.star}}`,
    `.as-pill{fill:${dark.pillBg};stroke:${dark.border}}`,
    '}',
    '</style>',
  ].join('')
}

/**
 * Apple's single elevation rule: a soft shadow-only filter applied strictly to a background squircle silhouette
 * behind the icon (never wrapping <image>), preventing WebKit/iOS Safari 1x offscreen rasterization blur.
 * Zero decorative gradients.
 */
export function buildProductShadowDef(): string {
  return '<filter id="product-shadow" x="-30%" y="-25%" width="160%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.5"/><feOffset dx="0" dy="2.5"/><feComponentTransfer><feFuncA type="linear" slope="0.16"/></feComponentTransfer></filter>'
}

/**
 * Flat Apple store utility card container with customizable dimensions: crisp 1px hairline border, zero card shadow or gradient.
 */
export function renderCardShellWithSize(
  theme: CardTheme,
  width: number,
  height: number,
  radius: number = CARD_RADIUS
): string {
  return `<rect class="as-shell" x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="${escapeXml(theme.bg)}" stroke="${escapeXml(theme.border)}" stroke-width="1"/>`
}

/**
 * Flat Apple store utility card container: 18px radius, crisp 1px hairline border, zero card shadow or gradient.
 */
export function renderCardShell(theme: CardTheme): string {
  return renderCardShellWithSize(theme, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS)
}

function hashSeed(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0
  }
  return hash
}

function getFallbackSurface(seed: string): { bg: string; fg: string } {
  const index = hashSeed(seed) % FALLBACK_COLORS.length
  return FALLBACK_COLORS[index] ?? { bg: '#1d1d1f', fg: '#ffffff' }
}

function getInitialGlyph(appName: string): string {
  const first = getFirstGrapheme(appName)
  if (!first) return 'A'
  return first.toUpperCase()
}

function isSafeExternalIconUrl(url?: string): url is string {
  if (!url) return false
  return /^https:\/\/.+/i.test(url) && !/\.webp(\?.*)?$/i.test(url)
}

export interface RenderSquircleIconOptions {
  x: number
  y: number
  size: number
  appName: string
  seed: string
  /** Inlined Base64 PNG/JPEG data URI (or external URL only when explicitly allowed for local browser preview) */
  iconDataUri?: string
  externalUrl?: string
  allowExternalIcons?: boolean
}

/**
 * Renders a product-elevated Apple squircle app icon with hairline contour.
 * Falls back to a flat monochrome/Apple-blue squircle initial when no safe PNG/JPEG data URI is available.
 */
export function renderSquircleIcon(options: RenderSquircleIconOptions): string {
  const {
    x,
    y,
    size,
    appName,
    seed,
    iconDataUri,
    externalUrl,
    allowExternalIcons = false,
  } = options
  const squirclePath = buildSquirclePath(size)
  const clipId = `squircle-${size}`

  // Guardrail #1 & #2: Only allow PNG/JPEG Base64 data URIs unless browser preview explicitly opts in
  const safeDataUri =
    iconDataUri && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(iconDataUri)
      ? iconDataUri
      : undefined
  const href =
    safeDataUri ??
    (allowExternalIcons && isSafeExternalIconUrl(externalUrl) ? externalUrl : undefined)

  let body: string
  if (href) {
    body = `<image href="${escapeXml(href)}" x="0" y="0" width="${size}" height="${size}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"/>`
  } else {
    const surface = getFallbackSurface(seed)
    const initial = escapeXml(getInitialGlyph(appName))
    const fontSize = Math.round(size * 0.42)
    const textY = Math.round(size * 0.52)
    body = [
      `<path d="${squirclePath}" fill="${surface.bg}"/>`,
      `<text x="${size / 2}" y="${textY}" text-anchor="middle" dominant-baseline="central" fill="${surface.fg}" font-family="${FONT_DISPLAY}" font-size="${fontSize}" font-weight="600">${initial}</text>`,
    ].join('')
  }

  return [
    `<g transform="translate(${x}, ${y})">`,
    `<path d="${squirclePath}" fill="#000000" filter="url(#product-shadow)"/>`,
    body,
    `<path d="${squirclePath}" fill="none" stroke="rgba(128,128,128,0.18)" stroke-width="0.75"/>`,
    '</g>',
  ].join('')
}

/**
 * Crisp 5-point star glyph for App Store ratings.
 */
export function renderStarIcon(x: number, y: number, size: number, color: string): string {
  const scale = size / 24
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path class="as-star" d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.5L12 17.31 6.16 20.38l1.12-6.5L2.55 9.27l6.53-.95L12 2.4z" fill="${escapeXml(color)}"/></g>`
}

/**
 * Renders the restrained monochrome 5-star App Store rating row centered at `centerX`.
 */
export function renderFiveStarRow(
  centerX: number,
  y: number,
  rating: number,
  filledColor: string,
  emptyColor: string
): string {
  const starSize = 9.5
  const gap = 2
  const totalWidth = starSize * 5 + gap * 4
  const startX = centerX - totalWidth / 2
  const filledCount = Math.max(0, Math.min(5, Math.round(rating)))

  const stars: string[] = []
  for (let i = 0; i < 5; i++) {
    const sx = startX + i * (starSize + gap)
    const isFilled = i < filledCount
    const opacity = isFilled ? '1' : '0.24'
    const color = isFilled ? filledColor : emptyColor
    const cls = isFilled ? 'as-star' : 'as-muted'
    const scale = (starSize / 24).toFixed(4)
    stars.push(
      `<g transform="translate(${sx.toFixed(1)}, ${y}) scale(${scale})" opacity="${opacity}"><path class="${cls}" d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.5L12 17.31 6.16 20.38l1.12-6.5L2.55 9.27l6.53-.95L12 2.4z" fill="${escapeXml(color)}"/></g>`
    )
  }

  return stars.join('')
}
