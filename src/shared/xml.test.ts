import { describe, expect, it } from 'vitest'
import { escapeXml, formatCompactNumber, measureVisualWidth, truncateByVisualWidth } from './xml'

describe('escapeXml', () => {
  it('escapes all 5 XML special characters', () => {
    expect(escapeXml(`App & <Studio> "Pro" '2026'`)).toBe(
      'App &amp; &lt;Studio&gt; &quot;Pro&quot; &apos;2026&apos;'
    )
  })

  it('strips illegal XML 1.0 control characters, unpaired surrogates, and normalizes newlines', () => {
    expect(escapeXml('Hello\u0000\u0007World')).toBe('HelloWorld')
    expect(escapeXml('Bad\uD800Mid\uDC00End')).toBe('BadMidEnd')
    expect(escapeXml('Line1\r\nLine2\nLine3')).toBe('Line1 Line2 Line3')
  })

  it('preserves Korean, Japanese, and emoji characters safely', () => {
    expect(escapeXml('지니 노트 · メモ 🚀')).toBe('지니 노트 · メモ 🚀')
  })
})

describe('formatCompactNumber', () => {
  it('formats small, thousand, and million numbers cleanly', () => {
    expect(formatCompactNumber(0)).toBe('0')
    expect(formatCompactNumber(-5)).toBe('0')
    expect(formatCompactNumber(Number.NaN)).toBe('0')
    expect(formatCompactNumber(42)).toBe('42')
    expect(formatCompactNumber(999)).toBe('999')
    expect(formatCompactNumber(1000)).toBe('1K')
    expect(formatCompactNumber(1240)).toBe('1.2K')
    expect(formatCompactNumber(12500)).toBe('12.5K')
    expect(formatCompactNumber(999950)).toBe('1M')
    expect(formatCompactNumber(1_250_000)).toBe('1.3M')
  })
})

describe('measureVisualWidth & truncateByVisualWidth', () => {
  it('weights ASCII at 0.58 and CJK/emoji at 1.0', () => {
    expect(measureVisualWidth('abcd')).toBeCloseTo(2.32, 2)
    expect(measureVisualWidth('가나다')).toBeCloseTo(3.0, 2)
    expect(measureVisualWidth('🚀')).toBeCloseTo(1.0, 2)
  })

  it('returns original text when within visual width budget', () => {
    expect(truncateByVisualWidth('SwiftNotes', 10)).toBe('SwiftNotes')
    expect(truncateByVisualWidth('지니노트', 4)).toBe('지니노트')
  })

  it('truncates long Korean, ZWJ emoji, flags, and NFD strings without corrupting grapheme clusters', () => {
    const truncated = truncateByVisualWidth('가나다라마바사아자차카타파하', 6)
    expect(truncated.endsWith('…')).toBe(true)
    expect(measureVisualWidth(truncated)).toBeLessThanOrEqual(6)

    const emojiText = truncateByVisualWidth('🚀🔥✨🎉💡📱🎯', 4)
    expect(emojiText).toBe('🚀🔥✨…')
    expect(measureVisualWidth(emojiText)).toBeLessThanOrEqual(4)

    const zwjTruncated = truncateByVisualWidth('👨‍👩‍👧‍👦🇰🇷🇺🇸🚀✨', 3)
    expect(zwjTruncated).toBe('👨‍👩‍👧‍👦🇰🇷…')

    const nfdKorean = '가나다라마'.normalize('NFD')
    const nfdTruncated = truncateByVisualWidth(nfdKorean, 3)
    expect(nfdTruncated).toBe('가나…')

    expect(truncateByVisualWidth('Hello', Number.NaN)).toBe('')
    expect(truncateByVisualWidth('Hello', 0)).toBe('')
    expect(truncateByVisualWidth('Hello', 0.5)).toBe('')
  })
})
