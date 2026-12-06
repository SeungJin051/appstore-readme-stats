import type { PortfolioSummary } from '@/services/itunes/aggregator'
import { MAX_DOCK_ICONS } from '@/services/itunes/schema'
import { escapeXml, formatCompactNumber, truncateByVisualWidth } from '@/shared/xml'
import type { RenderLayoutOptions } from './renderSpotlight'
import {
  buildFallbackGradientDefs,
  buildSquircleClipDef,
  CARD_HEIGHT,
  CARD_WIDTH,
  FONT_FAMILY,
  renderSquircleIcon,
  renderStarIcon,
} from './squircle'

interface StatColumn {
  label: string
  value: string
  withStar?: boolean
}

function buildPortfolioStats(
  summary: PortfolioSummary,
  options: RenderLayoutOptions
): StatColumn[] {
  const { hide } = options
  const isColdStart = summary.totalRatings < 5 || hide.has('ratings')
  const columns: StatColumn[] = [
    {
      label: 'Shipped Apps',
      value: String(summary.totalApps),
    },
  ]

  if (!isColdStart) {
    columns.push({
      label: 'Avg Rating',
      value: summary.weightedRating.toFixed(1),
      withStar: true,
    })

    if (!hide.has('reviews')) {
      columns.push({
        label: 'Total Ratings',
        value: formatCompactNumber(summary.totalRatings),
      })
    }

    if (!hide.has('genre')) {
      columns.push({
        label: 'Top Genre',
        value: truncateByVisualWidth(summary.topGenre, 8.5),
      })
    } else if (columns.length < 4) {
      columns.push({
        label: 'Platforms',
        value: String(summary.platforms.length),
      })
    }
  } else {
    // Smart Cold-Start Defense: replace ratings/reviews with engineering signals
    columns.push({
      label: 'Platforms',
      value: String(summary.platforms.length),
    })

    if (!hide.has('genre')) {
      columns.push({
        label: 'Top Genre',
        value: truncateByVisualWidth(summary.topGenre, 9.5),
      })
    }

    if (!hide.has('since') && summary.sinceYear) {
      columns.push({
        label: 'Shipping Since',
        value: String(summary.sinceYear),
      })
    } else if (columns.length < 4) {
      columns.push({
        label: 'Storefronts',
        value: String(summary.countriesQueried.length),
      })
    }
  }

  return columns.slice(0, 4)
}

/**
 * Mode B: Portfolio Dock Layout for portfolios with 3 or more shipped apps.
 */
export function renderPortfolioDockCard(
  summary: PortfolioSummary,
  options: RenderLayoutOptions
): string {
  const { theme, title, hide, allowExternalIcons } = options

  const headerTitle = title
    ? truncateByVisualWidth(title, 22)
    : truncateByVisualWidth(`${summary.developerName} · App Store`, 22)
  const escapedTitle = escapeXml(headerTitle)

  const badgeText =
    !hide.has('since') && summary.sinceYear ? `Since ${summary.sinceYear}` : 'App Store'
  const badgeWidth = Math.max(76, Math.round(badgeText.length * 6.8 + 20))
  const badgeX = 471 - badgeWidth

  // Dynamic 3-or-4 column stats row
  const stats = buildPortfolioStats(summary, options)
  const gap = 8
  const totalWidth = 447
  const colWidth = (totalWidth - gap * (stats.length - 1)) / stats.length

  const statsSvg = stats
    .map((stat, idx) => {
      const x = 24 + idx * (colWidth + gap)
      const y = 52
      const h = 58
      const valueY = y + 31
      const labelY = y + 48

      let valueMarkup: string
      if (stat.withStar) {
        valueMarkup = [
          renderStarIcon(x + 12, y + 17, 15, theme.star),
          `<text x="${x + 31}" y="${valueY}" fill="${theme.textPrimary}" font-family="${FONT_FAMILY}" font-size="18" font-weight="700">${escapeXml(stat.value)}</text>`,
        ].join('')
      } else {
        const fontSize = stat.value.length > 9 ? 14 : stat.value.length > 6 ? 15.5 : 18
        valueMarkup = `<text x="${x + 12}" y="${valueY}" fill="${theme.textPrimary}" font-family="${FONT_FAMILY}" font-size="${fontSize}" font-weight="700">${escapeXml(stat.value)}</text>`
      }

      return [
        `<rect x="${x.toFixed(1)}" y="${y}" width="${colWidth.toFixed(1)}" height="${h}" rx="10" fill="${theme.pillBg}"/>`,
        valueMarkup,
        `<text x="${x + 12}" y="${labelY}" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="500">${escapeXml(stat.label)}</text>`,
      ].join('')
    })
    .join('')

  // Bottom Squircle Icon Dock (max 6 icons + "+N more" pill)
  const dockApps = summary.apps.slice(0, MAX_DOCK_ICONS)
  const iconSize = 36
  const iconStep = 44
  const dockStartX = 34
  const dockIconY = 131

  const dockIconsSvg = dockApps
    .map((app, index) =>
      renderSquircleIcon({
        x: dockStartX + index * iconStep,
        y: dockIconY,
        size: iconSize,
        appName: app.trackName,
        seed: `${app.trackId}-${app.trackName}`,
        iconDataUri: app.iconDataUri,
        externalUrl: app.artworkUrl100,
        allowExternalIcons,
      })
    )
    .join('')

  const extraCount = summary.totalApps - dockApps.length
  let moreBadgeSvg = ''
  if (extraCount > 0) {
    const moreText = `+${extraCount} more`
    const moreX = dockStartX + dockApps.length * iconStep + 4
    const moreW = Math.max(58, Math.round(moreText.length * 6.5 + 16))
    moreBadgeSvg = [
      `<rect x="${moreX}" y="137" width="${moreW}" height="24" rx="12" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>`,
      `<text x="${moreX + moreW / 2}" y="153" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(moreText)}</text>`,
    ].join('')
  }

  // Right dock metadata (platforms or countries when room permits)
  const ecosystemLabel = truncateByVisualWidth(summary.platforms.slice(0, 3).join(' · '), 12)
  const showEcosystemRight = extraCount <= 0 || dockApps.length <= 5
  const ecosystemSvg = showEcosystemRight
    ? `<text x="459" y="153" text-anchor="end" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="600">${escapeXml(ecosystemLabel)}</text>`
    : ''

  const ariaLabel = escapeXml(
    `${summary.developerName} App Store portfolio — ${summary.totalApps} shipped apps`
  )

  return [
    `<svg width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ariaLabel}">`,
    `<title>${ariaLabel}</title>`,
    `<defs>${buildSquircleClipDef(iconSize)}${buildFallbackGradientDefs()}</defs>`,
    `<rect x="0.5" y="0.5" width="${CARD_WIDTH - 1}" height="${CARD_HEIGHT - 1}" rx="12" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>`,
    // Header
    `<text x="24" y="31" fill="${theme.title}" font-family="${FONT_FAMILY}" font-size="15" font-weight="700">${escapedTitle}</text>`,
    `<rect x="${badgeX}" y="14" width="${badgeWidth}" height="23" rx="11.5" fill="${theme.pillBg}"/>`,
    `<text x="${badgeX + badgeWidth / 2}" y="29" text-anchor="middle" fill="${theme.accent}" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="600">${escapeXml(badgeText)}</text>`,
    // Core stats row
    statsSvg,
    // Squircle dock
    `<rect x="24" y="122" width="447" height="54" rx="12" fill="${theme.pillBg}"/>`,
    dockIconsSvg,
    moreBadgeSvg,
    ecosystemSvg,
    '</svg>',
  ].join('')
}
