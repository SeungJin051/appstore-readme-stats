import * as z from 'zod'

export const MAX_MEDIA_SLIDES = 4
export const DEFAULT_MEDIA_INTERVAL_SEC = 4
export const MIN_MEDIA_INTERVAL_SEC = 2
export const MAX_MEDIA_INTERVAL_SEC = 15
export const MEDIA_LAYOUTS = ['card', 'wide'] as const

export type MediaLayout = (typeof MEDIA_LAYOUTS)[number]

export interface MediaSlideInput {
  src: string
  title?: string
  description?: string
}

export interface MediaSlide extends MediaSlideInput {
  imageDataUri?: string
  imageWidth?: number
  imageHeight?: number
}

export interface MediaCardData {
  title?: string
  layout?: MediaLayout
  intervalSec: number
  slides: MediaSlide[]
}

export interface RawMediaInput {
  mediaItems?: string
  mediaTitle?: string
  mediaLayout?: string
  mediaInterval?: string | number
}

function cleanLine(value?: string): string {
  if (!value) return ''
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001F\u007F]+/g, ' ').trim()
}

export function isLocalMediaPath(src: string): boolean {
  const trimmed = src.trim()
  return Boolean(trimmed) && !/^https:\/\//i.test(trimmed) && isValidMediaSource(trimmed)
}

/**
 * Extracts a clean image URL/path from raw input, including GitHub drag-and-drop
 * Markdown (`![alt](https://...)`) and HTML (`<img src="https://..." />`) snippets.
 */
export function extractMediaSource(raw: string): { src: string; alt?: string } {
  const trimmed = cleanLine(raw)
  if (!trimmed) return { src: '' }

  const mdMatch = /^!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)$/.exec(trimmed)
  if (mdMatch) {
    const rawAlt = cleanLine(mdMatch[1])
    const alt = rawAlt && !/^(image|screenshot|img)$/i.test(rawAlt) ? rawAlt : undefined
    return { src: cleanLine(mdMatch[2]), alt }
  }

  const htmlMatch = /^<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*\/?>$/i.exec(trimmed)
  if (htmlMatch) {
    const altMatch = /\balt=["']([^"']+)["']/i.exec(trimmed)
    const rawAlt = cleanLine(altMatch?.[1])
    const alt = rawAlt && !/^(image|screenshot|img)$/i.test(rawAlt) ? rawAlt : undefined
    return { src: cleanLine(htmlMatch[1]), alt }
  }

  return { src: trimmed.replace(/^<(.+)>$/, '$1').trim() }
}

export function isValidMediaSource(src: string): boolean {
  const trimmed = src.trim()
  if (!trimmed || trimmed.length > 500) return false
  if (/[\0\r\n]/.test(trimmed)) return false
  if (/^https:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      return parsed.protocol === 'https:'
    } catch {
      return false
    }
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return false
  }
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('\\') ||
    /(^|[/\\])\.\.([/\\]|$)/.test(trimmed)
  ) {
    return false
  }
  return /\.(png|jpe?g)$/i.test(trimmed)
}

export function parseMediaItems(raw?: string): MediaSlideInput[] {
  if (!raw || !raw.trim()) return []
  const rawEntries = raw
    .split(/\r?\n|\s+\|\s+/)
    .map(entry => entry.trim())
    .filter(Boolean)

  const slides: MediaSlideInput[] = []
  for (const entry of rawEntries) {
    if (slides.length >= MAX_MEDIA_SLIDES) break
    const parts = entry.split(/\s*::\s*/).map(cleanLine)
    const extracted = extractMediaSource(parts[0] ?? '')
    const src = extracted.src
    if (!src) continue
    if (!isValidMediaSource(src)) {
      throw new z.ZodError([
        {
          code: 'custom',
          path: ['mediaItems'],
          message: `Invalid media_items source "${src}" (use https:// URL, GitHub pasted image, or relative .png/.jpg path inside repo)`,
        },
      ])
    }

    let title: string | undefined
    let description: string | undefined
    if (parts.length >= 3) {
      title = parts[1] ? parts[1].slice(0, 60) : undefined
      description = parts.slice(2).join(' · ').slice(0, 140) || undefined
    } else if (parts.length === 2) {
      description = parts[1] ? parts[1].slice(0, 140) : undefined
    } else if (extracted.alt) {
      title = extracted.alt.slice(0, 60)
    }

    slides.push({ src, title, description })
  }

  return slides
}

const MediaInputSchema = z.object({
  mediaSlides: z.array(
    z.object({
      src: z.string().min(1),
      title: z.string().max(60).optional(),
      description: z.string().max(140).optional(),
    })
  ),
  mediaTitle: z
    .string()
    .optional()
    .transform(v => cleanLine(v) || undefined)
    .refine(v => v === undefined || v.length <= 60, {
      message: 'media_title must be 60 characters or fewer',
    }),
  mediaLayout: z.enum(MEDIA_LAYOUTS),
  mediaInterval: z
    .number()
    .int()
    .min(MIN_MEDIA_INTERVAL_SEC, {
      message: `media_interval must be between ${MIN_MEDIA_INTERVAL_SEC} and ${MAX_MEDIA_INTERVAL_SEC} seconds`,
    })
    .max(MAX_MEDIA_INTERVAL_SEC, {
      message: `media_interval must be between ${MIN_MEDIA_INTERVAL_SEC} and ${MAX_MEDIA_INTERVAL_SEC} seconds`,
    }),
})

export type MediaInput = z.infer<typeof MediaInputSchema>

export function parseMediaInput(raw: RawMediaInput): MediaInput {
  const mediaSlides = parseMediaItems(raw.mediaItems)
  const rawLayout = (raw.mediaLayout ?? 'card').trim().toLowerCase() || 'card'
  const rawInterval = raw.mediaInterval
  let parsedInterval = DEFAULT_MEDIA_INTERVAL_SEC
  if (rawInterval !== undefined && String(rawInterval).trim() !== '') {
    const num = Number(String(rawInterval).trim())
    if (!Number.isInteger(num)) {
      throw new z.ZodError([
        {
          code: 'custom',
          path: ['mediaInterval'],
          message: `Invalid media_interval "${rawInterval}" (expected integer seconds ${MIN_MEDIA_INTERVAL_SEC}-${MAX_MEDIA_INTERVAL_SEC})`,
        },
      ])
    }
    parsedInterval = num
  }

  return MediaInputSchema.parse({
    mediaSlides,
    mediaTitle: raw.mediaTitle,
    mediaLayout: rawLayout,
    mediaInterval: parsedInterval,
  })
}
