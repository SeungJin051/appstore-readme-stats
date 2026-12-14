import type { OssContributedRepo, OssContributionsSummary } from '@/services/github/contributions'
import {
  escapeXml,
  formatCompactNumber,
  measureVisualWidth,
  truncateByVisualWidth,
} from '@/shared/xml'
import { resolveTheme, type ThemeName } from '@/themes'
import {
  buildAutoThemeStyle,
  buildSquirclePath,
  CARD_HEIGHT,
  CARD_WIDTH,
  FONT_DISPLAY,
  FONT_TEXT,
  renderCardShell,
} from './squircle'

export interface RenderOssContributionsOptions {
  theme?: ThemeName | string
  colorScheme?: 'auto' | 'light' | 'dark'
  title?: string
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

function renderSquircleAvatar(params: {
  x: number
  y: number
  size: number
  clipId: string
  href?: string
  monogram: string
  bg: string
  border: string
  accent: string
}): { defs: string; body: string } {
  const { x, y, size, clipId, href, monogram, bg, border, accent } = params
  const path = buildSquirclePath(size)

  if (href) {
    return {
      defs: `<clipPath id="${clipId}"><path d="${path}"/></clipPath>`,
      body: [
        `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">`,
        `<path class="as-card-bg" d="${path}" fill="${escapeXml(bg)}"/>`,
        `<image href="${escapeXml(href)}" x="0" y="0" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>`,
        `<path class="as-line" d="${path}" fill="none" stroke="${escapeXml(border)}" stroke-width="0.9"/>`,
        '</g>',
      ].join(''),
    }
  }

  return {
    defs: '',
    body: [
      `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">`,
      `<path class="as-card-bg as-line" d="${path}" fill="${escapeXml(bg)}" stroke="${escapeXml(border)}" stroke-width="0.9"/>`,
      `<text class="as-accent" x="${(size / 2).toFixed(1)}" y="${(size * 0.65).toFixed(1)}" text-anchor="middle" fill="${escapeXml(accent)}" font-family="${FONT_DISPLAY}" font-size="${Math.round(size * 0.48)}" font-weight="600">${escapeXml(monogram)}</text>`,
      '</g>',
    ].join(''),
  }
}

function resolveAvatarHref(repo: OssContributedRepo, allowExternal: boolean): string | undefined {
  if (isSafeDataUri(repo.ownerAvatarDataUri)) return repo.ownerAvatarDataUri
  if (allowExternal && isSafePreviewUrl(repo.ownerAvatarUrl)) return repo.ownerAvatarUrl
  return undefined
}

/**
 * Pure TypeScript Apple-style Open Source Contributions SVG card (`495x195`).
 * Showcases top external open-source repositories where the developer merged PRs,
 * using Apple squircle owner avatars and the shared Bento header rhythm.
 */
export function renderOssContributionsCard(
  summary: OssContributionsSummary,
  options: RenderOssContributionsOptions = {}
): string {
  const resolved = resolveTheme(options.theme)
  const scheme = options.colorScheme ?? 'auto'
  const theme = scheme === 'dark' && resolved.darkTheme ? resolved.darkTheme : resolved.theme
  const darkTheme = scheme === 'auto' ? resolved.darkTheme : undefined
  const isAuto = Boolean(darkTheme)
  const allowExternal = options.allowExternalIcons ?? false

  const rawTitle = options.title?.trim() || 'Open Source'
  const rightCaption =
    summary.totalRepos > 0
      ? `${formatCompactNumber(summary.totalRepos)} ${summary.totalRepos === 1 ? 'Repo' : 'Repos'} · ${formatCompactNumber(summary.totalMergedPRs)} ${summary.totalMergedPRs === 1 ? 'PR' : 'PRs'}`
      : `@${summary.username}`

  const captionUnits = measureVisualWidth(rightCaption)
  const titleMaxUnits = Math.max(6, (CARD_WIDTH - 64 - captionUnits * 12.2) / 21)
  const displayTitle = truncateByVisualWidth(rawTitle, titleMaxUnits)

  const repos = summary.repos.slice(0, 4)
  const defsParts: string[] = []
  const bodyParts: string[] = []

  if (repos.length === 0) {
    bodyParts.push(
      `<rect class="as-pill as-line" x="24" y="84" width="${CARD_WIDTH - 48}" height="88" rx="12" fill="${escapeXml(theme.pillBg)}" stroke="${escapeXml(theme.border)}" stroke-width="1"/>`,
      `<text class="as-primary" x="${CARD_WIDTH / 2}" y="121" text-anchor="middle" fill="${escapeXml(theme.textPrimary)}" font-family="${FONT_DISPLAY}" font-size="14" font-weight="600" letter-spacing="-0.2">No public external PRs yet</text>`,
      `<text class="as-muted" x="${CARD_WIDTH / 2}" y="143" text-anchor="middle" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="400" letter-spacing="-0.1">Merged PRs to open-source repos appear here automatically.</text>`
    )
  } else if (repos.length <= 2) {
    // Full-width sleek Apple rows when showing 1–2 repos
    const rowW = CARD_WIDTH - 48
    const rowH = 46
    const gapY = 10
    const startY = repos.length === 1 ? 106 : 80

    repos.forEach((repo, idx) => {
      const x = 24
      const y = startY + idx * (rowH + gapY)
      const avatarSize = 28
      const href = resolveAvatarHref(repo, allowExternal)
      const monogram = (repo.owner || repo.name || 'O').charAt(0).toUpperCase()
      const avatar = renderSquircleAvatar({
        x: x + 10,
        y: y + 9,
        size: avatarSize,
        clipId: `oss-av-${idx}`,
        href,
        monogram,
        bg: theme.bg,
        border: theme.border,
        accent: theme.accent,
      })
      if (avatar.defs) defsParts.push(avatar.defs)

      const prLabel = `${formatCompactNumber(repo.mergedPRs)} ${repo.mergedPRs === 1 ? 'PR' : 'PRs'}`
      const starLabel = repo.stars > 0 ? `★ ${formatCompactNumber(repo.stars)}` : ''
      const rightMeta = starLabel ? `${starLabel} · ${prLabel}` : prLabel
      const rightMetaPx = Math.ceil(measureVisualWidth(rightMeta) * 12) + 22
      const availableTitlePx = Math.max(120, rowW - 46 - rightMetaPx)
      const maxTitleUnits = Math.max(8, availableTitlePx / 13.8)
      const titleLabel = truncateByVisualWidth(repo.nameWithOwner, maxTitleUnits)
      const textClipId = `oss-row-clip-${idx}`
      defsParts.push(
        `<clipPath id="${textClipId}"><rect x="${x + 44}" y="${y}" width="${availableTitlePx + 2}" height="${rowH}"/></clipPath>`
      )

      const subParts: string[] = []
      if (repo.language) {
        const dotColor = repo.languageColor || theme.accent
        subParts.push(
          `<circle cx="${(x + 49.5).toFixed(1)}" cy="${(y + 32.5).toFixed(1)}" r="2.8" fill="${escapeXml(dotColor)}"/>`,
          `<text class="as-muted" x="${(x + 56).toFixed(1)}" y="${(y + 36).toFixed(1)}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="10.5" font-weight="400" letter-spacing="-0.08">${escapeXml(truncateByVisualWidth(repo.language, 14))}</text>`
        )
      } else {
        subParts.push(
          `<text class="as-muted" x="${(x + 46).toFixed(1)}" y="${(y + 36).toFixed(1)}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="10.5" font-weight="400" letter-spacing="-0.08">Open Source Contributor</text>`
        )
      }

      bodyParts.push(
        `<rect class="as-pill as-line" x="${x}" y="${y}" width="${rowW}" height="${rowH}" rx="10" fill="${escapeXml(theme.pillBg)}" stroke="${escapeXml(theme.border)}" stroke-width="1"/>`,
        avatar.body,
        `<g clip-path="url(#${textClipId})">`,
        `<text class="as-title" x="${x + 46}" y="${y + 20}" fill="${escapeXml(theme.title)}" font-family="${FONT_DISPLAY}" font-size="13" font-weight="600" letter-spacing="-0.2">${escapeXml(titleLabel)}</text>`,
        subParts.join(''),
        '</g>',
        `<text class="as-primary" x="${x + rowW - 12}" y="${y + 27.5}" text-anchor="end" fill="${escapeXml(theme.textPrimary)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="600" letter-spacing="-0.12">${escapeXml(rightMeta)}</text>`
      )
    })
  } else {
    // Crisp 2x2 Apple Bento grid for 3–4 repos
    const innerLeft = 24
    const gapX = 11
    const gapY = 10
    const tileW = (CARD_WIDTH - innerLeft * 2 - gapX) / 2 // 218
    const tileH = 46
    const startY = 80

    repos.forEach((repo, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const x = innerLeft + col * (tileW + gapX)
      const y = startY + row * (tileH + gapY)
      const avatarSize = 28
      const href = resolveAvatarHref(repo, allowExternal)
      const monogram = (repo.owner || repo.name || 'O').charAt(0).toUpperCase()
      const avatar = renderSquircleAvatar({
        x: x + 9,
        y: y + 9,
        size: avatarSize,
        clipId: `oss-av-${idx}`,
        href,
        monogram,
        bg: theme.bg,
        border: theme.border,
        accent: theme.accent,
      })
      if (avatar.defs) defsParts.push(avatar.defs)

      const textClipId = `oss-tile-clip-${idx}`
      defsParts.push(
        `<clipPath id="${textClipId}"><rect x="${(x + 42).toFixed(1)}" y="${y.toFixed(1)}" width="${(tileW - 51).toFixed(1)}" height="${tileH}"/></clipPath>`
      )

      const titleLabel = truncateByVisualWidth(repo.nameWithOwner, 12.2)
      const prText = `${formatCompactNumber(repo.mergedPRs)} ${repo.mergedPRs === 1 ? 'PR' : 'PRs'}`
      const metaText = repo.stars > 0 ? `★ ${formatCompactNumber(repo.stars)} · ${prText}` : prText
      const hasDot = Boolean(repo.languageColor)
      const metaX = hasDot ? x + 53 : x + 44

      bodyParts.push(
        `<rect class="as-pill as-line" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tileW.toFixed(1)}" height="${tileH}" rx="10" fill="${escapeXml(theme.pillBg)}" stroke="${escapeXml(theme.border)}" stroke-width="1"/>`,
        avatar.body,
        `<g clip-path="url(#${textClipId})">`,
        `<text class="as-title" x="${(x + 44).toFixed(1)}" y="${(y + 20).toFixed(1)}" fill="${escapeXml(theme.title)}" font-family="${FONT_DISPLAY}" font-size="12" font-weight="600" letter-spacing="-0.18">${escapeXml(titleLabel)}</text>`,
        hasDot
          ? `<circle cx="${(x + 47).toFixed(1)}" cy="${(y + 32.5).toFixed(1)}" r="2.6" fill="${escapeXml(repo.languageColor!)}"/>`
          : '',
        `<text class="as-muted" x="${metaX.toFixed(1)}" y="${(y + 36).toFixed(1)}" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="10.5" font-weight="400" letter-spacing="-0.08">${escapeXml(truncateByVisualWidth(metaText, 13.5))}</text>`,
        '</g>'
      )
    })
  }

  const styleSvg = isAuto ? buildAutoThemeStyle(theme, darkTheme) : ''
  const defsSvg = defsParts.length > 0 ? `<defs>${defsParts.join('')}</defs>` : ''
  const ariaLabel = `${rawTitle} — ${rightCaption}`

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
    `<title>${escapeXml(ariaLabel)}</title>`,
    styleSvg,
    defsSvg,
    renderCardShell(theme),
    `<text class="as-muted" x="24" y="29" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">Contributions</text>`,
    `<text class="as-title" x="24" y="54" fill="${escapeXml(theme.title)}" font-family="${FONT_DISPLAY}" font-size="20" font-weight="600" letter-spacing="-0.37">${escapeXml(displayTitle)}</text>`,
    `<text class="as-muted" x="${CARD_WIDTH - 24}" y="54" text-anchor="end" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="400" letter-spacing="-0.08">${escapeXml(truncateByVisualWidth(rightCaption, 26))}</text>`,
    `<line class="as-line" x1="24" y1="68" x2="${CARD_WIDTH - 24}" y2="68" stroke="${escapeXml(theme.border)}" stroke-width="1"/>`,
    bodyParts.join(''),
    '</svg>',
  ].join('')
}
