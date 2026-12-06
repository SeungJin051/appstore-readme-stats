import { escapeXml } from '@/shared/xml'

export const CARD_WIDTH = 495
export const CARD_HEIGHT = 195
export const FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

const FALLBACK_GRADIENTS: ReadonlyArray<[string, string]> = [
  ['#0A84FF', '#5E5CE6'],
  ['#30D158', '#00C7BE'],
  ['#FF9F0A', '#FF375F'],
  ['#BF5AF2', '#5E5CE6'],
  ['#64D2FF', '#007AFF'],
  ['#FF6961', '#FF9F0A'],
]

function roundCoord(value: number): string {
  return String(Math.round(value * 100) / 100)
}

/**
 * Generates an Apple HIG-inspired continuous-curvature squircle SVG path for a square of `size x size`.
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

function hashSeed(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0
  }
  return hash
}

export function getFallbackGradient(seed: string): { id: string; start: string; end: string } {
  const index = hashSeed(seed) % FALLBACK_GRADIENTS.length
  const [start, end] = FALLBACK_GRADIENTS[index] ?? ['#0A84FF', '#5E5CE6']
  return {
    id: `fallback-grad-${index}`,
    start,
    end,
  }
}

export function buildFallbackGradientDefs(): string {
  return FALLBACK_GRADIENTS.map(
    ([start, end], index) =>
      `<linearGradient id="fallback-grad-${index}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${start}"/><stop offset="100%" stop-color="${end}"/></linearGradient>`
  ).join('')
}

function getInitialGlyph(appName: string): string {
  const first = Array.from(appName.trim())[0]
  if (!first) return 'A'
  return first.toUpperCase()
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
 * Renders a squircle-clipped app icon with Apple's subtle inner border.
 * Falls back to a gradient squircle with the app's initial when no safe data URI is available.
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
  const href = safeDataUri ?? (allowExternalIcons && externalUrl ? externalUrl : undefined)

  let body: string
  if (href) {
    body = `<image href="${escapeXml(href)}" x="0" y="0" width="${size}" height="${size}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"/>`
  } else {
    const grad = getFallbackGradient(seed)
    const initial = escapeXml(getInitialGlyph(appName))
    const fontSize = Math.round(size * 0.46)
    const textY = Math.round(size * 0.52)
    body = [
      `<path d="${squirclePath}" fill="url(#${grad.id})"/>`,
      `<text x="${size / 2}" y="${textY}" text-anchor="middle" dominant-baseline="central" fill="#FFFFFF" font-family="${FONT_FAMILY}" font-size="${fontSize}" font-weight="700">${initial}</text>`,
    ].join('')
  }

  return [
    `<g transform="translate(${x}, ${y})">`,
    body,
    `<path d="${squirclePath}" fill="none" stroke="rgba(128,128,128,0.18)" stroke-width="0.75"/>`,
    '</g>',
  ].join('')
}

/**
 * Crisp 5-point star vector icon for ratings.
 */
export function renderStarIcon(x: number, y: number, size: number, color: string): string {
  const scale = size / 24
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.5L12 17.31 6.16 20.38l1.12-6.5L2.55 9.27l6.53-.95L12 2.4z" fill="${escapeXml(color)}"/></g>`
}
