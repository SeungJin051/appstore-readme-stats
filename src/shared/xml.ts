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

// Strip lone/unpaired UTF-16 surrogates (illegal in XML 1.0 Char production)
const UNPAIRED_SURROGATE_REGEX =
  /(?:[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF])/g

/**
 * Escapes untrusted business strings before inserting into single-line SVG XML text/attributes.
 */
export function escapeXml(input: string): string {
  return input
    .replace(INVALID_XML_CONTROL_CHARS, '')
    .replace(UNPAIRED_SURROGATE_REGEX, '')
    .replace(/[\r\n]+/g, ' ')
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
  if (!Number.isSafeInteger(rounded)) {
    return '999B+'
  }

  if (rounded < 1000) {
    return String(rounded)
  }

  const units: ReadonlyArray<{ threshold: number; suffix: string }> = [
    { threshold: 1_000_000_000, suffix: 'B' },
    { threshold: 1_000_000, suffix: 'M' },
    { threshold: 1_000, suffix: 'K' },
  ]

  for (let i = 0; i < units.length; i++) {
    const unit = units[i]
    if (!unit) continue
    if (rounded >= unit.threshold) {
      const scaled = Math.round((rounded / unit.threshold) * 10) / 10
      // Handle boundary rounding like 999_950 -> 1000K => 1M
      if (scaled >= 1000 && i > 0) {
        const nextUnit = units[i - 1]
        if (nextUnit) {
          return `1${nextUnit.suffix}`
        }
      }
      const formatted = Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(1)
      return `${formatted}${unit.suffix}`
    }
  }

  return String(rounded)
}

const WIDE_CHAR_REGEX =
  /[\u1100-\u11FF\u2E80-\u303F\u3040-\u30FF\u3130-\u318F\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7A3\uF900-\uFAFF\uFF00-\uFFEF]|\p{Extended_Pictographic}|\p{Regional_Indicator}/u

const NARROW_WIDTH = 0.58
const WIDE_WIDTH = 1.0
const ELLIPSIS_WIDTH = 0.58

const GRAPHEME_SEGMENTER =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined

export function splitGraphemes(text: string): string[] {
  const normalized = text.normalize('NFC')
  if (GRAPHEME_SEGMENTER) {
    const clusters: string[] = []
    for (const seg of GRAPHEME_SEGMENTER.segment(normalized)) {
      clusters.push(seg.segment)
    }
    return clusters
  }
  return Array.from(normalized)
}

export function getFirstGrapheme(text: string): string {
  const trimmed = text.trim()
  if (!trimmed) return ''
  return splitGraphemes(trimmed)[0] ?? ''
}

/**
 * Computes visual width of a single grapheme cluster using CJK/emoji = 1.0 and ASCII/Latin = 0.58.
 */
export function getCharVisualWidth(grapheme: string): number {
  return WIDE_CHAR_REGEX.test(grapheme) ? WIDE_WIDTH : NARROW_WIDTH
}

/**
 * Computes approximate visual width in em-like units for SVG text overflow defense.
 */
export function measureVisualWidth(text: string): number {
  let width = 0
  for (const ch of splitGraphemes(text)) {
    width += getCharVisualWidth(ch)
  }
  return Math.round(width * 100) / 100
}

/**
 * Truncates text so its visual width does not exceed `maxUnits`, appending an ellipsis when trimmed.
 */
export function truncateByVisualWidth(text: string, maxUnits: number): string {
  const normalized = text.trim().normalize('NFC')
  if (!Number.isFinite(maxUnits) || maxUnits <= 0 || normalized.length === 0) {
    return ''
  }

  if (measureVisualWidth(normalized) <= maxUnits) {
    return normalized
  }

  if (maxUnits < ELLIPSIS_WIDTH) {
    return ''
  }

  const budget = Math.max(0, maxUnits - ELLIPSIS_WIDTH)
  let current = 0
  let result = ''

  for (const ch of splitGraphemes(normalized)) {
    const chWidth = getCharVisualWidth(ch)
    if (current + chWidth > budget) {
      break
    }
    result += ch
    current += chWidth
  }

  return `${result.trimEnd()}…`
}
