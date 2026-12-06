import type { PortfolioSummary } from '@/services/itunes/aggregator'
import { MAX_DOCK_ICONS } from '@/services/itunes/schema'
import { escapeXml, formatCompactNumber, truncateByVisualWidth } from '@/shared/xml'
import type { RenderLayoutOptions } from './renderSpotlight'
import {
  buildProductShadowDef,
  buildSquircleClipDef,
  buildSquirclePath,
  CARD_HEIGHT,
  CARD_WIDTH,
  FONT_DISPLAY,
  FONT_TEXT,
  renderCardShell,
  renderSquircleIcon,
  renderStarIcon,
} from './squircle'

interface StatColumn {
  caption: string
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
      caption: 'Shipped Apps',
      value: String(summary.totalApps),
    },
  ]

  if (!isColdStart) {
    columns.push({
      caption: 'Avg Rating',
      value: summary.weightedRating.toFixed(1),
      withStar: true,
    })

    if (!hide.has('reviews')) {
      columns.push({
        caption: 'Total Ratings',
        value: formatCompactNumber(summary.totalRatings),
      })
    }

    if (!hide.has('genre')) {
      columns.push({
        caption: 'Category',
        value: truncateByVisualWidth(summary.topGenre, 8.5),
      })
    } else if (columns.length < 4) {
      columns.push({
        caption: 'Platforms',
        value: String(summary.platforms.length),
      })
    }
  } else {
    // Smart Cold-Start Defense: swap ratings/reviews with engineering metrics
    columns.push({
      caption: 'Platforms',
      value: String(summary.platforms.length),
    })

    if (!hide.has('genre')) {
      columns.push({
        caption: 'Category',
        value: truncateByVisualWidth(summary.topGenre, 9.5),
      })
    }

    if (!hide.has('since') && summary.sinceYear) {
      columns.push({
        caption: 'Since',
        value: String(summary.sinceYear),
      })
    } else if (columns.length < 4) {
      columns.push({
        caption: 'Storefronts',
        value: String(summary.countriesQueried.length),
      })
    }
  }

  return columns.slice(0, 4)
}

/**
 * Mode B: Apple-quiet hairline metric strip + elevated squircle app dock (3+ apps).
 * Strictly follows Apple typography (400/600, tight negative tracking) and zero decorative gradients.
 */
export function renderPortfolioDockCard(
  summary: PortfolioSummary,
  options: RenderLayoutOptions
): string {
  const { theme, title, hide, allowExternalIcons } = options

  const displayName = escapeXml(truncateByVisualWidth(title ?? summary.developerName, 22))

  const rightMetaParts: string[] = []
  if (!hide.has('since') && summary.sinceYear) {
    rightMetaParts.push(`Since ${summary.sinceYear}`)
  }
  const stores = summary.countriesQueried.map(c => c.toUpperCase()).join(' · ')
  if (stores) {
    rightMetaParts.push(stores)
  }
  const rightMeta = escapeXml(rightMetaParts.join(' · '))

  // Quiet App Store horizontal spec strip with 1px vertical hairlines
  const stats = buildPortfolioStats(summary, options)
  const stripLeft = 24
  const stripWidth = 447
  const colWidth = stripWidth / stats.length

  const statsSvg = stats
    .map((stat, idx) => {
      const cx = stripLeft + colWidth * idx + colWidth / 2
      const divider =
        idx > 0
          ? `<line x1="${(stripLeft + colWidth * idx).toFixed(1)}" y1="71" x2="${(stripLeft + colWidth * idx).toFixed(1)}" y2="108" stroke="${theme.border}" stroke-width="1"/>`
          : ''

      let valueSvg: string
      if (stat.withStar) {
        const textHalf = 15
        valueSvg = [
          renderStarIcon(cx - textHalf - 9, 90, 13.5, theme.star),
          `<text x="${(cx + 8).toFixed(1)}" y="104" text-anchor="middle" fill="${theme.textPrimary}" font-family="${FONT_DISPLAY}" font-size="21" font-weight="600" letter-spacing="-0.37">${escapeXml(stat.value)}</text>`,
        ].join('')
      } else {
        const fontSize = stat.value.length > 9 ? 15.5 : stat.value.length > 6 ? 17 : 21
        const fontFam = fontSize >= 19 ? FONT_DISPLAY : FONT_TEXT
        valueSvg = `<text x="${cx.toFixed(1)}" y="104" text-anchor="middle" fill="${theme.textPrimary}" font-family="${fontFam}" font-size="${fontSize}" font-weight="600" letter-spacing="-0.32">${escapeXml(stat.value)}</text>`
      }

      return [
        divider,
        `<text x="${cx.toFixed(1)}" y="80" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(stat.caption)}</text>`,
        valueSvg,
      ].join('')
    })
    .join('')

  // Floating product-elevated squircle icons directly on the clean surface
  const dockApps = summary.apps.slice(0, MAX_DOCK_ICONS)
  const iconSize = 38
  const iconStep = 47
  const dockStartX = 24
  const dockIconY = 135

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

  // Matching squircle overflow tile in Parchment / dark tile step
  const extraCount = summary.totalApps - dockApps.length
  let moreSquircleSvg = ''
  if (extraCount > 0) {
    const moreX = dockStartX + dockApps.length * iconStep
    const squirclePath = buildSquirclePath(iconSize)
    moreSquircleSvg = [
      `<g transform="translate(${moreX}, ${dockIconY})">`,
      `<path d="${squirclePath}" fill="${theme.pillBg}" stroke="${theme.border}" stroke-width="1"/>`,
      `<text x="${iconSize / 2}" y="${Math.round(iconSize * 0.52)}" text-anchor="middle" dominant-baseline="central" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="12" font-weight="600">+${extraCount}</text>`,
      '</g>',
    ].join('')
  }

  const ecosystemLabel = truncateByVisualWidth(summary.platforms.slice(0, 3).join(' · '), 12)
  const ecosystemSvg = `<text x="471" y="158" text-anchor="end" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="12" font-weight="400" letter-spacing="-0.12">${escapeXml(ecosystemLabel)}</text>`

  const ariaLabel = escapeXml(
    `${summary.developerName} App Store portfolio — ${summary.totalApps} shipped apps`
  )

  return [
    `<svg width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ariaLabel}">`,
    `<title>${ariaLabel}</title>`,
    `<defs>${buildProductShadowDef()}${buildSquircleClipDef(iconSize)}</defs>`,
    renderCardShell(theme),
    // Quiet Apple header (SF Pro Text 400 kicker + SF Pro Display 600 tight headline)
    `<text x="24" y="24" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">App Store</text>`,
    `<text x="24" y="46" fill="${theme.title}" font-family="${FONT_DISPLAY}" font-size="19" font-weight="600" letter-spacing="-0.37">${displayName}</text>`,
    `<text x="471" y="45" text-anchor="end" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="12" font-weight="400" letter-spacing="-0.12">${rightMeta}</text>`,
    // Crisp 1px hairlines framing the spec strip
    `<line x1="24" y1="59" x2="471" y2="59" stroke="${theme.border}" stroke-width="1"/>`,
    statsSvg,
    `<line x1="24" y1="120" x2="471" y2="120" stroke="${theme.border}" stroke-width="1"/>`,
    // Floating squircle dock
    dockIconsSvg,
    moreSquircleSvg,
    ecosystemSvg,
    '</svg>',
  ].join('')
}
