import type { AggregatedApp, PortfolioSummary } from '@/services/itunes/aggregator'
import type { HideOption } from '@/services/itunes/schema'
import { escapeXml, formatCompactNumber, truncateByVisualWidth } from '@/shared/xml'
import type { CardTheme } from '@/themes'
import {
  buildFallbackGradientDefs,
  buildSquircleClipDef,
  CARD_HEIGHT,
  CARD_WIDTH,
  FONT_FAMILY,
  renderSquircleIcon,
  renderStarIcon,
} from './squircle'

export interface RenderLayoutOptions {
  theme: CardTheme
  title?: string
  hide: ReadonlySet<HideOption>
  allowExternalIcons?: boolean
}

function renderSingleAppBody(
  app: AggregatedApp,
  summary: PortfolioSummary,
  options: RenderLayoutOptions
): string {
  const { theme, hide, allowExternalIcons } = options
  const isColdStart = summary.totalRatings < 5 || hide.has('ratings') || app.totalRatings < 5

  const iconSvg = renderSquircleIcon({
    x: 24,
    y: 70,
    size: 64,
    appName: app.trackName,
    seed: `${app.trackId}-${app.trackName}`,
    iconDataUri: app.iconDataUri,
    externalUrl: app.artworkUrl100,
    allowExternalIcons,
  })

  const displayAppName = escapeXml(truncateByVisualWidth(app.trackName, 16.5))
  const subtitleParts: string[] = []
  if (!hide.has('genre') && app.primaryGenreName) {
    subtitleParts.push(truncateByVisualWidth(app.primaryGenreName, 11))
  }
  subtitleParts.push(`v${truncateByVisualWidth(app.version, 8)}`)
  const subtitleText = escapeXml(subtitleParts.join(' · '))

  // Engineering tags row under app title
  const osLabel = app.minimumOsVersion ? `iOS ${app.minimumOsVersion}+` : 'App Store'
  const platformLabel = truncateByVisualWidth(app.platforms.slice(0, 3).join(' · '), 14)

  const osPillWidth = Math.max(58, Math.round(osLabel.length * 6.5 + 16))
  const platformPillX = 104 + osPillWidth + 8
  const platformPillWidth = Math.min(
    248 - osPillWidth,
    Math.max(62, Math.round(platformLabel.length * 6.5 + 16))
  )

  // Right callout box: Rating (when >= 5 & not hidden) OR Cold-Start Engineering Metric
  let rightCallout: string
  if (!isColdStart) {
    const ratingStr = app.weightedRating.toFixed(1)
    const countCaption = hide.has('reviews')
      ? 'App Store'
      : `${formatCompactNumber(app.totalRatings)} ratings`
    rightCallout = [
      `<rect x="361" y="68" width="110" height="72" rx="10" fill="${theme.pillBg}"/>`,
      renderStarIcon(382, 81, 18, theme.star),
      `<text x="405" y="96" fill="${theme.textPrimary}" font-family="${FONT_FAMILY}" font-size="20" font-weight="700">${escapeXml(ratingStr)}</text>`,
      `<text x="416" y="122" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="11" font-weight="500">${escapeXml(countCaption)}</text>`,
    ].join('')
  } else {
    const hasSince = !hide.has('since') && app.releaseYear !== undefined
    const topCaption = hasSince ? 'SHIPPING SINCE' : 'LATEST BUILD'
    const mainVal = hasSince ? String(app.releaseYear) : `v${truncateByVisualWidth(app.version, 7)}`
    const subVal = hasSince ? `Latest v${truncateByVisualWidth(app.version, 7)}` : osLabel
    rightCallout = [
      `<rect x="361" y="68" width="110" height="72" rx="10" fill="${theme.pillBg}"/>`,
      `<text x="416" y="86" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="9" font-weight="600" letter-spacing="0.6">${escapeXml(topCaption)}</text>`,
      `<text x="416" y="109" text-anchor="middle" fill="${theme.textPrimary}" font-family="${FONT_FAMILY}" font-size="18" font-weight="700">${escapeXml(mainVal)}</text>`,
      `<text x="416" y="127" text-anchor="middle" fill="${theme.accent}" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="600">${escapeXml(subVal)}</text>`,
    ].join('')
  }

  // Footer strip
  const footerLeftParts: string[] = []
  if (!hide.has('since') && summary.sinceYear) {
    footerLeftParts.push(`Shipping Since ${summary.sinceYear}`)
  } else {
    footerLeftParts.push('1 Shipped App')
  }
  const footerRight = summary.countriesQueried.map(c => c.toUpperCase()).join(' · ')

  return [
    iconSvg,
    `<text x="104" y="89" fill="${theme.textPrimary}" font-family="${FONT_FAMILY}" font-size="17" font-weight="700">${displayAppName}</text>`,
    `<text x="104" y="109" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="12" font-weight="500">${subtitleText}</text>`,
    `<rect x="104" y="119" width="${osPillWidth}" height="21" rx="6" fill="${theme.pillBg}"/>`,
    `<text x="${104 + osPillWidth / 2}" y="133" text-anchor="middle" fill="${theme.textPrimary}" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="600">${escapeXml(osLabel)}</text>`,
    `<rect x="${platformPillX}" y="119" width="${platformPillWidth}" height="21" rx="6" fill="${theme.pillBg}"/>`,
    `<text x="${platformPillX + platformPillWidth / 2}" y="133" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="500">${escapeXml(platformLabel)}</text>`,
    rightCallout,
    `<line x1="24" y1="156" x2="471" y2="156" stroke="${theme.border}" stroke-width="1" opacity="0.55"/>`,
    `<text x="24" y="176" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="11" font-weight="500">${escapeXml(footerLeftParts.join(' · '))}</text>`,
    `<text x="471" y="176" text-anchor="end" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="600" letter-spacing="0.4">${escapeXml(footerRight)}</text>`,
  ].join('')
}

function renderTwoAppBentoBody(
  apps: [AggregatedApp, AggregatedApp],
  summary: PortfolioSummary,
  options: RenderLayoutOptions
): string {
  const { theme, hide, allowExternalIcons } = options
  const globalColdStart = summary.totalRatings < 5 || hide.has('ratings')

  const tiles = apps.map((app, idx) => {
    const tileX = idx === 0 ? 24 : 255
    const tileY = 60
    const tileW = 216
    const tileH = 114

    const iconSvg = renderSquircleIcon({
      x: tileX + 14,
      y: tileY + 14,
      size: 44,
      appName: app.trackName,
      seed: `${app.trackId}-${app.trackName}`,
      iconDataUri: app.iconDataUri,
      externalUrl: app.artworkUrl100,
      allowExternalIcons,
    })

    const name = escapeXml(truncateByVisualWidth(app.trackName, 9.2))
    const subLabel = !hide.has('genre')
      ? truncateByVisualWidth(app.primaryGenreName, 11)
      : truncateByVisualWidth(app.platforms.join(' · '), 11)

    const versionLabel = `v${truncateByVisualWidth(app.version, 7)}`
    const showRating = !globalColdStart && app.totalRatings >= 5

    let rightMetric: string
    if (showRating) {
      const ratingLabel = hide.has('reviews')
        ? app.weightedRating.toFixed(1)
        : `${app.weightedRating.toFixed(1)} (${formatCompactNumber(app.totalRatings)})`
      const starX = tileX + tileW - 14 - Math.round(ratingLabel.length * 6.4) - 16
      rightMetric = [
        renderStarIcon(starX, tileY + 80, 12, theme.star),
        `<text x="${tileX + tileW - 14}" y="${tileY + 90}" text-anchor="end" fill="${theme.textPrimary}" font-family="${FONT_FAMILY}" font-size="11.5" font-weight="600">${escapeXml(ratingLabel)}</text>`,
      ].join('')
    } else {
      const engMetric = app.minimumOsVersion
        ? `iOS ${app.minimumOsVersion}+`
        : !hide.has('since') && app.releaseYear
          ? `Since ${app.releaseYear}`
          : (app.platforms[0] ?? 'iOS')
      rightMetric = `<text x="${tileX + tileW - 14}" y="${tileY + 90}" text-anchor="end" fill="${theme.accent}" font-family="${FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(engMetric)}</text>`
    }

    return [
      `<rect x="${tileX}" y="${tileY}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.pillBg}"/>`,
      iconSvg,
      `<text x="${tileX + 68}" y="${tileY + 32}" fill="${theme.textPrimary}" font-family="${FONT_FAMILY}" font-size="13.5" font-weight="700">${name}</text>`,
      `<text x="${tileX + 68}" y="${tileY + 49}" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="11" font-weight="500">${escapeXml(subLabel)}</text>`,
      `<line x1="${tileX + 14}" y1="${tileY + 71}" x2="${tileX + tileW - 14}" y2="${tileY + 71}" stroke="${theme.border}" stroke-width="1" opacity="0.5"/>`,
      `<text x="${tileX + 14}" y="${tileY + 90}" fill="${theme.textMuted}" font-family="${FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(versionLabel)}</text>`,
      rightMetric,
    ].join('')
  })

  return tiles.join('')
}

/**
 * Mode A: Spotlight Layout for portfolios with 1–2 shipped apps.
 */
export function renderSpotlightCard(
  summary: PortfolioSummary,
  options: RenderLayoutOptions
): string {
  const { theme, title } = options
  const headerTitle = title
    ? truncateByVisualWidth(title, 20)
    : truncateByVisualWidth(`${summary.developerName} · App Store`, 20)
  const escapedTitle = escapeXml(headerTitle)

  const iconSize = summary.apps.length === 1 ? 64 : 44
  const body =
    summary.apps.length === 1
      ? renderSingleAppBody(summary.apps[0]!, summary, options)
      : renderTwoAppBentoBody([summary.apps[0]!, summary.apps[1]!], summary, options)

  const ariaLabel = escapeXml(
    `${summary.developerName} App Store portfolio — ${summary.totalApps} shipped ${summary.totalApps === 1 ? 'app' : 'apps'}`
  )

  return [
    `<svg width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ariaLabel}">`,
    `<title>${ariaLabel}</title>`,
    `<defs>${buildSquircleClipDef(iconSize)}${buildFallbackGradientDefs()}</defs>`,
    `<rect x="0.5" y="0.5" width="${CARD_WIDTH - 1}" height="${CARD_HEIGHT - 1}" rx="12" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>`,
    // Header
    `<text x="24" y="31" fill="${theme.title}" font-family="${FONT_FAMILY}" font-size="15" font-weight="700">${escapedTitle}</text>`,
    `<rect x="331" y="14" width="140" height="23" rx="11.5" fill="${theme.pillBg}"/>`,
    `<circle cx="344" cy="25.5" r="3.5" fill="${theme.accent}"/>`,
    `<text x="353" y="29" fill="${theme.accent}" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="600">Shipped on App Store</text>`,
    `<line x1="24" y1="47" x2="471" y2="47" stroke="${theme.border}" stroke-width="1" opacity="0.55"/>`,
    body,
    '</svg>',
  ].join('')
}
