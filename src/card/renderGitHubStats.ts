import type { GitHubStatsSummary } from '@/services/github/fetcher'
import type { GitHubHideOption } from '@/services/github/schema'
import {
  escapeXml,
  formatCompactNumber,
  measureVisualWidth,
  truncateByVisualWidth,
} from '@/shared/xml'
import { resolveTheme, type ThemeName } from '@/themes'
import {
  buildAutoThemeStyle,
  CARD_HEIGHT,
  CARD_WIDTH,
  FONT_DISPLAY,
  FONT_TEXT,
  renderCardShell,
} from './squircle'

export interface RenderGitHubStatsOptions {
  theme?: ThemeName | string
  colorScheme?: 'auto' | 'light' | 'dark'
  title?: string
  hide?: GitHubHideOption[]
}

interface MetricColumn {
  label: string
  value: string
}

function selectMetricColumns(
  stats: GitHubStatsSummary,
  hide: ReadonlySet<GitHubHideOption>
): MetricColumn[] {
  const columns: MetricColumn[] = []

  if (!hide.has('stars')) {
    columns.push({ label: 'Stars', value: formatCompactNumber(stats.totalStars) })
  }

  if (stats.totalCommits !== undefined && !hide.has('commits')) {
    columns.push({ label: 'Commits', value: formatCompactNumber(stats.totalCommits) })
  }

  if (stats.totalPRs !== undefined && !hide.has('prs')) {
    columns.push({ label: 'PRs', value: formatCompactNumber(stats.totalPRs) })
  }

  if (!hide.has('repos') && columns.length < 4) {
    columns.push({ label: 'Repos', value: formatCompactNumber(stats.publicRepos) })
  }

  if (stats.totalIssues !== undefined && !hide.has('issues') && columns.length < 4) {
    columns.push({ label: 'Issues', value: formatCompactNumber(stats.totalIssues) })
  }

  // Graceful fallback columns when unauthenticated REST mode has no commit/PR counts
  if (columns.length < 3) {
    columns.push({ label: 'Followers', value: formatCompactNumber(stats.followers) })
  }
  if (columns.length < 4 && stats.sinceYear) {
    columns.push({ label: 'Since', value: String(stats.sinceYear) })
  }

  return columns.slice(0, 4)
}

/**
 * Pure TypeScript Apple-style GitHub Stats SVG card (`495x195`).
 * Matches the exact 2-tier eyebrow + Display header and hairline KPI rhythm of Portfolio Dock & Spotlight cards.
 */
export function renderGitHubStatsCard(
  stats: GitHubStatsSummary,
  options: RenderGitHubStatsOptions = {}
): string {
  const resolved = resolveTheme(options.theme)
  const scheme = options.colorScheme ?? 'auto'
  const theme = scheme === 'dark' && resolved.darkTheme ? resolved.darkTheme : resolved.theme
  const darkTheme = scheme === 'auto' ? resolved.darkTheme : undefined
  const isAuto = Boolean(darkTheme)
  const hide = new Set<GitHubHideOption>(options.hide ?? [])

  const rawTitle = options.title?.trim() || 'GitHub'
  const rightCaption = stats.sinceYear
    ? `Since ${stats.sinceYear}`
    : `${formatCompactNumber(stats.publicRepos)} ${stats.publicRepos === 1 ? 'Repo' : 'Repos'}`
  const captionUnits = measureVisualWidth(rightCaption)
  const titleMaxUnits = Math.max(10, Math.floor((CARD_WIDTH - 48 - captionUnits * 10.5) / 17))
  const displayTitle = truncateByVisualWidth(rawTitle, titleMaxUnits)

  const columns = selectMetricColumns(stats, hide)
  const showLanguages = !hide.has('languages') && stats.topLanguages.length > 0

  const metricTopY = showLanguages ? 91 : 114
  const metricValY = showLanguages ? 119 : 144
  const dividerTop = showLanguages ? 80 : 98
  const dividerBottom = showLanguages ? 124 : 152

  const innerLeft = 24
  const innerWidth = CARD_WIDTH - innerLeft * 2
  const colWidth = columns.length > 0 ? innerWidth / columns.length : innerWidth

  const metricParts: string[] = []
  columns.forEach((col, index) => {
    const cx = innerLeft + colWidth * (index + 0.5)
    if (index > 0) {
      const lx = innerLeft + colWidth * index
      metricParts.push(
        `<line class="as-line" x1="${lx.toFixed(1)}" y1="${dividerTop}" x2="${lx.toFixed(1)}" y2="${dividerBottom}" stroke="${escapeXml(theme.border)}" stroke-width="1"/>`
      )
    }
    const valSize = measureVisualWidth(col.value) > 6 ? 19 : 22
    metricParts.push(
      `<text class="as-muted" x="${cx.toFixed(1)}" y="${metricTopY}" text-anchor="middle" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(col.label)}</text>`,
      `<text class="as-primary" x="${cx.toFixed(1)}" y="${metricValY}" text-anchor="middle" fill="${escapeXml(theme.textPrimary)}" font-family="${FONT_DISPLAY}" font-size="${valSize}" font-weight="600" letter-spacing="-0.37">${escapeXml(col.value)}</text>`
    )
  })

  // Sleek 5px macOS Storage-bar style language breakdown
  let languageSectionSvg = ''
  let langClipDef = ''
  if (showLanguages) {
    const barX = 24
    const barY = 146
    const barW = CARD_WIDTH - 48
    const barH = 5
    const gap = 2
    const langs = stats.topLanguages.slice(0, 4)
    const totalPct = langs.reduce((sum, l) => sum + l.percentage, 0) || 100
    const usableW = barW - gap * Math.max(0, langs.length - 1)

    langClipDef = `<clipPath id="gh-lang-bar"><rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="2.5"/></clipPath>`

    const segments: string[] = []
    let cursorX = barX
    langs.forEach((lang, idx) => {
      const isLast = idx === langs.length - 1
      const segW = isLast
        ? Math.max(4, barX + barW - cursorX)
        : Math.max(6, Math.round((lang.percentage / totalPct) * usableW))
      segments.push(
        `<rect x="${cursorX.toFixed(1)}" y="${barY}" width="${segW.toFixed(1)}" height="${barH}" fill="${escapeXml(lang.color)}"/>`
      )
      cursorX += segW + gap
    })

    const legendItems: string[] = []
    const slotW = barW / langs.length
    langs.forEach((lang, idx) => {
      const maxLabelUnits = langs.length >= 4 ? 9 : 13
      const shortName = truncateByVisualWidth(lang.name, maxLabelUnits)
      const labelText = `${shortName} ${lang.percentage}%`
      const lx = barX + idx * slotW
      legendItems.push(
        `<circle cx="${(lx + 3.5).toFixed(1)}" cy="168.5" r="3" fill="${escapeXml(lang.color)}"/>`,
        `<text class="as-muted" x="${(lx + 11).toFixed(1)}" y="172" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(labelText)}</text>`
      )
    })

    languageSectionSvg = [
      `<rect class="as-pill" x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="2.5" fill="${escapeXml(theme.pillBg)}"/>`,
      `<g clip-path="url(#gh-lang-bar)">${segments.join('')}</g>`,
      ...legendItems,
    ].join('')
  }

  const styleSvg = isAuto ? buildAutoThemeStyle(theme, darkTheme) : ''
  const defsSvg = langClipDef ? `<defs>${langClipDef}</defs>` : ''
  const ariaLabel = `${rawTitle} Activity Stats`

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
    `<title>${escapeXml(ariaLabel)}</title>`,
    styleSvg,
    defsSvg,
    renderCardShell(theme),
    `<text class="as-muted" x="24" y="29" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">Activity</text>`,
    `<text class="as-title" x="24" y="54" fill="${escapeXml(theme.title)}" font-family="${FONT_DISPLAY}" font-size="20" font-weight="600" letter-spacing="-0.37">${escapeXml(displayTitle)}</text>`,
    `<text class="as-muted" x="${CARD_WIDTH - 24}" y="54" text-anchor="end" fill="${escapeXml(theme.textMuted)}" font-family="${FONT_TEXT}" font-size="11.5" font-weight="400" letter-spacing="-0.08">${escapeXml(truncateByVisualWidth(rightCaption, 26))}</text>`,
    `<line class="as-line" x1="24" y1="68" x2="${CARD_WIDTH - 24}" y2="68" stroke="${escapeXml(theme.border)}" stroke-width="1"/>`,
    metricParts.join(''),
    languageSectionSvg,
    '</svg>',
  ].join('')
}
