const XML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

// Strip XML 1.0 illegal control characters while preserving tab, LF, CR
// eslint-disable-next-line no-control-regex
const INVALID_XML_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g

/**
 * Escapes untrusted business strings before inserting into SVG XML.
 */
export function escapeXml(input: string): string {
  return input
    .replace(INVALID_XML_CONTROL_CHARS, '')
    .replace(/[&<>"']/g, ch => XML_ESCAPE_MAP[ch] ?? ch)
}

/**
 * Formats counts into compact notation (e.g. 1240 -> '1.2K', 1000000 -> '1M').
 */
export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return '0'
  }

  const rounded = Math.round(value)
  if (rounded < 1000) {
    return String(rounded)
  }

  const units: Array<{ threshold: number; suffix: string }> = [
    { threshold: 1_000_000_000, suffix: 'B' },
    { threshold: 1_000_000, suffix: 'M' },
    { threshold: 1_000, suffix: 'K' },
  ]

  for (let i = 0; i < units.length; i++) {
    const unit = units[i]!
    if (rounded >= unit.threshold) {
      const scaled = Math.round((rounded / unit.threshold) * 10) / 10
      // Handle boundary rounding like 999_950 -> 1000K => 1M
      if (scaled >= 1000 && i > 0) {
        const nextUnit = units[i - 1]!
        return `1${nextUnit.suffix}`
      }
      const formatted = Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(1)
      return `${formatted}${unit.suffix}`
    }
  }

  return String(rounded)
}

const WIDE_CHAR_REGEX =
  /[\u1100-\u11FF\u2E80-\u303F\u3040-\u30FF\u3130-\u318F\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7A3\uF900-\uFAFF\uFF00-\uFFEF]|\p{Extended_Pictographic}/u

const NARROW_WIDTH = 0.58
const WIDE_WIDTH = 1.0
const ELLIPSIS_WIDTH = 0.58

/**
 * Computes visual width of a single Unicode code point using CJK/emoji = 1.0 and ASCII/Latin = 0.58.
 */
export function getCharVisualWidth(char: string): number {
  return WIDE_CHAR_REGEX.test(char) ? WIDE_WIDTH : NARROW_WIDTH
}

/**
 * Computes approximate visual width in em-like units for SVG text overflow defense.
 */
export function measureVisualWidth(text: string): number {
  let width = 0
  for (const ch of Array.from(text)) {
    width += getCharVisualWidth(ch)
  }
  return Math.round(width * 100) / 100
}

/**
 * Truncates text so its visual width does not exceed `maxUnits`, appending an ellipsis when trimmed.
 */
export function truncateByVisualWidth(text: string, maxUnits: number): string {
  const normalized = text.trim()
  if (maxUnits <= 0 || normalized.length === 0) {
    return ''
  }

  if (measureVisualWidth(normalized) <= maxUnits) {
    return normalized
  }

  const budget = Math.max(0, maxUnits - ELLIPSIS_WIDTH)
  let current = 0
  let result = ''

  for (const ch of Array.from(normalized)) {
    const chWidth = getCharVisualWidth(ch)
    if (current + chWidth > budget) {
      break
    }
    result += ch
    current += chWidth
  }

  return `${result.trimEnd()}…`
}
