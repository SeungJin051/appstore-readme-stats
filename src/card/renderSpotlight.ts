import type { HideOption } from '@/services/itunes/schema'
import { resolveStoreKind, type AggregatedApp, type PortfolioSummary } from '@/services/types'
import { MIN_RATINGS_FOR_DISPLAY } from '@/shared/constants'
import {
  escapeXml,
  formatCompactNumber,
  measureVisualWidth,
  truncateByVisualWidth,
} from '@/shared/xml'
import type { CardTheme } from '@/themes'
import {
  buildAutoThemeStyle,
  buildProductShadowDef,
  buildSquircleClipDef,
  CARD_HEIGHT,
  CARD_WIDTH,
  FONT_DISPLAY,
  FONT_TEXT,
  renderCardShell,
  renderFiveStarRow,
  renderSquircleIcon,
  renderStarIcon,
} from './squircle'

export interface RenderLayoutOptions {
  theme: CardTheme
  darkTheme?: CardTheme
  isAuto?: boolean
  title?: string
  hide: ReadonlySet<HideOption>
  showDownloads?: boolean
  allowExternalIcons?: boolean
}

function formatMinimumOsLabel(app: AggregatedApp, isPlayStore: boolean): string {
  if (isPlayStore) {
    return app.minimumOsVersion ? `Android ${app.minimumOsVersion}+` : 'Android'
  }
  if (!app.minimumOsVersion) return 'App Store'
  const onlyMac = app.platforms.length === 1 && app.platforms[0] === 'Mac'
  const onlyVision = app.platforms.length === 1 && app.platforms[0] === 'Vision'
  const onlyIpad = app.platforms.length === 1 && app.platforms[0] === 'iPad'
  const prefix = onlyMac ? 'macOS' : onlyVision ? 'visionOS' : onlyIpad ? 'iPadOS' : 'iOS'
  return `${prefix} ${app.minimumOsVersion}+`
}

function renderSingleAppSheet(
  app: AggregatedApp,
  summary: PortfolioSummary,
  options: RenderLayoutOptions
): string {
  const { theme, title, hide, showDownloads = false, allowExternalIcons } = options
  const isPlayStore = resolveStoreKind(summary.store) === 'playstore'
  const storeLabel = isPlayStore ? 'Google Play' : 'App Store'

  const isColdStart =
    summary.totalRatings < MIN_RATINGS_FOR_DISPLAY ||
    hide.has('ratings') ||
    app.totalRatings < MIN_RATINGS_FOR_DISPLAY

  const iconSvg = renderSquircleIcon({
    x: 24,
    y: 24,
    size: 68,
    appName: app.trackName,
    seed: `${app.trackId}-${app.trackName}`,
    iconDataUri: app.iconDataUri,
    externalUrl: app.artworkUrl100,
    allowExternalIcons,
  })

  const hasVersion = Boolean(app.version)
  const versionText = hasVersion
    ? `v${truncateByVisualWidth(app.version, 7)}`
    : isPlayStore
      ? 'Android'
      : 'v1.0'
  const storefronts = summary.countriesQueried.map(c => c.toUpperCase()).join(' · ')
  const rightTopWidth = Math.max(
    measureVisualWidth(versionText) * 0.65,
    measureVisualWidth(storefronts) * 0.55
  )
  const titleBudget = Math.max(8, Math.min(15.5, 16.5 - rightTopWidth))
  const devBudget = Math.max(12, Math.min(20, 22 - rightTopWidth * 0.7))

  const displayAppName = escapeXml(truncateByVisualWidth(app.trackName, titleBudget))
  const devLabel = title
    ? truncateByVisualWidth(title, devBudget)
    : truncateByVisualWidth(
        !hide.has('genre')
          ? `${summary.developerName} · ${app.primaryGenreName}`
          : summary.developerName,
        devBudget
      )

  const osLabel = formatMinimumOsLabel(app, isPlayStore)
  const osFontSize = measureVisualWidth(osLabel) > 6.5 ? 16 : 19
  const platformLabel = isPlayStore
    ? 'Google Play'
    : truncateByVisualWidth(app.platforms.slice(0, 3).join(' · '), 14)

  const colCenters = [98.5, 247.5, 396.5] as const

  let col1Markup: string
  if (!isColdStart) {
    const ratingCaption = hide.has('reviews')
      ? `${storeLabel} Rating`
      : `${formatCompactNumber(app.totalRatings)} Ratings`
    col1Markup = [
      `<text class="as-muted" x="${colCenters[0]}" y="131" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(ratingCaption)}</text>`,
      `<text class="as-primary" x="${colCenters[0]}" y="156" text-anchor="middle" fill="${theme.textPrimary}" font-family="${FONT_DISPLAY}" font-size="22" font-weight="600" letter-spacing="-0.37">${escapeXml(app.weightedRating.toFixed(1))}</text>`,
      renderFiveStarRow(colCenters[0], 163, app.weightedRating, theme.star, theme.textMuted),
    ].join('')
  } else {
    const hasSince = !hide.has('since') && app.releaseYear !== undefined
    const col1Caption = hasSince ? 'Shipping Since' : 'Latest Release'
    const col1Main = hasSince ? String(app.releaseYear) : versionText
    const col1MainSize = measureVisualWidth(col1Main) > 6.5 ? 16.5 : 21
    const col1Sub = hasSince ? (hasVersion ? `Latest ${versionText}` : storeLabel) : 'Active Build'
    col1Markup = [
      `<text class="as-muted" x="${colCenters[0]}" y="131" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(col1Caption)}</text>`,
      `<text class="as-primary" x="${colCenters[0]}" y="156" text-anchor="middle" fill="${theme.textPrimary}" font-family="${FONT_DISPLAY}" font-size="${col1MainSize}" font-weight="600" letter-spacing="-0.37">${escapeXml(col1Main)}</text>`,
      `<text class="as-muted" x="${colCenters[0]}" y="173" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(col1Sub)}</text>`,
    ].join('')
  }

  const showDownloadsCol2 = isPlayStore && showDownloads && Boolean(app.installsText)
  const col2Caption = showDownloadsCol2 ? 'Downloads' : 'Compatibility'
  const col2Main = showDownloadsCol2 ? (app.installsText ?? 'Android') : osLabel
  const col2MainSize = showDownloadsCol2
    ? measureVisualWidth(col2Main) > 6.5
      ? 16.5
      : 21
    : osFontSize
  const col2Sub = showDownloadsCol2
    ? app.minimumOsVersion
      ? `Android ${app.minimumOsVersion}+`
      : 'Google Play'
    : platformLabel

  const col2Markup = [
    `<text class="as-muted" x="${colCenters[1]}" y="131" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(col2Caption)}</text>`,
    `<text class="as-primary" x="${colCenters[1]}" y="156" text-anchor="middle" fill="${theme.textPrimary}" font-family="${FONT_DISPLAY}" font-size="${col2MainSize}" font-weight="600" letter-spacing="-0.28">${escapeXml(col2Main)}</text>`,
    `<text class="as-muted" x="${colCenters[1]}" y="173" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(col2Sub)}</text>`,
  ].join('')

  const showGenreCol3 = !hide.has('genre')
  const hasSinceCol3 = !hide.has('since') && app.releaseYear !== undefined
  const col3Caption = showGenreCol3 ? 'Category' : hasSinceCol3 ? 'Since' : 'Storefront'
  const col3Main = showGenreCol3
    ? truncateByVisualWidth(app.primaryGenreName, 8.2)
    : hasSinceCol3
      ? String(app.releaseYear)
      : truncateByVisualWidth(storefronts, 8.2)
  const col3Sub =
    showGenreCol3 && hasSinceCol3
      ? `Since ${app.releaseYear}`
      : showGenreCol3 || hasSinceCol3
        ? truncateByVisualWidth(storefronts, 11)
        : storeLabel
  const col3FontSize = measureVisualWidth(col3Main) > 6.2 ? 15.5 : 18

  const col3Markup = [
    `<text class="as-muted" x="${colCenters[2]}" y="131" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(col3Caption)}</text>`,
    `<text class="as-primary" x="${colCenters[2]}" y="156" text-anchor="middle" fill="${theme.textPrimary}" font-family="${FONT_DISPLAY}" font-size="${col3FontSize}" font-weight="600" letter-spacing="-0.28">${escapeXml(col3Main)}</text>`,
    `<text class="as-muted" x="${colCenters[2]}" y="173" text-anchor="middle" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(col3Sub)}</text>`,
  ].join('')

  return [
    iconSvg,
    `<text class="as-muted" x="108" y="38" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${storeLabel}</text>`,
    `<text class="as-title" x="108" y="63" fill="${theme.title}" font-family="${FONT_DISPLAY}" font-size="21" font-weight="600" letter-spacing="-0.37">${displayAppName}</text>`,
    `<text class="as-muted" x="108" y="83" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="13" font-weight="400" letter-spacing="-0.15">${escapeXml(devLabel)}</text>`,
    `<text class="as-accent" x="471" y="40" text-anchor="end" fill="${theme.accent}" font-family="${FONT_TEXT}" font-size="13" font-weight="600" letter-spacing="-0.15">${escapeXml(versionText)}</text>`,
    `<text class="as-muted" x="471" y="57" text-anchor="end" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400">${escapeXml(storefronts)}</text>`,
    `<line class="as-line" x1="24" y1="109" x2="471" y2="109" stroke="${theme.border}" stroke-width="1"/>`,
    col1Markup,
    `<line class="as-line" x1="173" y1="125" x2="173" y2="171" stroke="${theme.border}" stroke-width="1"/>`,
    col2Markup,
    `<line class="as-line" x1="322" y1="125" x2="322" y2="171" stroke="${theme.border}" stroke-width="1"/>`,
    col3Markup,
  ].join('')
}

function renderTwoAppSplit(
  apps: [AggregatedApp, AggregatedApp],
  summary: PortfolioSummary,
  options: RenderLayoutOptions
): string {
  const { theme, title, hide, showDownloads = false, allowExternalIcons } = options
  const isPlayStore = resolveStoreKind(summary.store) === 'playstore'
  const storeLabel = isPlayStore ? 'Google Play' : 'App Store'
  const globalColdStart = summary.totalRatings < MIN_RATINGS_FOR_DISPLAY || hide.has('ratings')

  const storefronts = summary.countriesQueried.map(c => c.toUpperCase()).join(' · ')
  const rightHeader =
    !hide.has('since') && summary.sinceYear
      ? `${storeLabel} · Since ${summary.sinceYear}`
      : `${storeLabel} · ${storefronts}`
  const headerBudget = Math.max(10, 26 - measureVisualWidth(rightHeader) * 0.78)
  const headerTitle = escapeXml(truncateByVisualWidth(title ?? summary.developerName, headerBudget))

  const columns = apps.map((app, idx) => {
    const colX = idx === 0 ? 24 : 264
    const colEnd = idx === 0 ? 231 : 471

    const iconSvg = renderSquircleIcon({
      x: colX,
      y: 64,
      size: 50,
      appName: app.trackName,
      seed: `${app.trackId}-${app.trackName}`,
      iconDataUri: app.iconDataUri,
      externalUrl: app.artworkUrl100,
      allowExternalIcons,
    })

    const name = escapeXml(truncateByVisualWidth(app.trackName, 9.2))
    const sub = escapeXml(
      !hide.has('genre')
        ? truncateByVisualWidth(app.primaryGenreName, 11)
        : truncateByVisualWidth(app.platforms.join(' · '), 11)
    )

    const useDownloadsLeft = isPlayStore && showDownloads && Boolean(app.installsText)
    const leftCaption = useDownloadsLeft ? 'Downloads' : app.version ? 'Version' : 'Platform'
    const leftValue = useDownloadsLeft
      ? (app.installsText ?? 'Android')
      : app.version
        ? `v${truncateByVisualWidth(app.version, 7)}`
        : formatMinimumOsLabel(app, isPlayStore)
    const leftValueSize = measureVisualWidth(leftValue) > 6.5 ? 12.5 : 14

    const showRating = !globalColdStart && app.totalRatings >= MIN_RATINGS_FOR_DISPLAY

    let rightSpec: string
    if (showRating) {
      const ratingCaption = hide.has('reviews')
        ? 'Rating'
        : `${formatCompactNumber(app.totalRatings)} ratings`
      const ratingStr = app.weightedRating.toFixed(1)
      const starX = colEnd - Math.round(ratingStr.length * 8.5) - 15
      rightSpec = [
        `<text class="as-muted" x="${colEnd}" y="143" text-anchor="end" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(ratingCaption)}</text>`,
        renderStarIcon(starX, 152, 12.5, theme.star),
        `<text class="as-primary" x="${colEnd}" y="164" text-anchor="end" fill="${theme.textPrimary}" font-family="${FONT_DISPLAY}" font-size="15.5" font-weight="600" letter-spacing="-0.22">${escapeXml(ratingStr)}</text>`,
      ].join('')
    } else {
      const hasMinOs = Boolean(app.minimumOsVersion)
      const hasSince = !hide.has('since') && app.releaseYear !== undefined
      const rightCaption = hasMinOs ? 'Compatibility' : hasSince ? 'Release' : 'Platform'
      const rightValue = hasMinOs
        ? formatMinimumOsLabel(app, isPlayStore)
        : hasSince
          ? `Since ${app.releaseYear}`
          : (app.platforms[0] ?? (isPlayStore ? 'Android' : 'iOS'))
      const rightValueSize = measureVisualWidth(rightValue) > 6.5 ? 12.5 : 14
      rightSpec = [
        `<text class="as-muted" x="${colEnd}" y="143" text-anchor="end" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(rightCaption)}</text>`,
        `<text class="as-accent" x="${colEnd}" y="164" text-anchor="end" fill="${theme.accent}" font-family="${FONT_TEXT}" font-size="${rightValueSize}" font-weight="600" letter-spacing="-0.22">${escapeXml(rightValue)}</text>`,
      ].join('')
    }

    return [
      iconSvg,
      `<text class="as-primary" x="${colX + 62}" y="84" fill="${theme.textPrimary}" font-family="${FONT_TEXT}" font-size="15" font-weight="600" letter-spacing="-0.22">${name}</text>`,
      `<text class="as-muted" x="${colX + 62}" y="102" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="12" font-weight="400" letter-spacing="-0.12">${sub}</text>`,
      `<text class="as-muted" x="${colX}" y="143" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="11" font-weight="400" letter-spacing="-0.08">${escapeXml(leftCaption)}</text>`,
      `<text class="as-primary" x="${colX}" y="164" fill="${theme.textPrimary}" font-family="${FONT_TEXT}" font-size="${leftValueSize}" font-weight="600" letter-spacing="-0.22">${escapeXml(leftValue)}</text>`,
      rightSpec,
    ].join('')
  })

  return [
    `<text class="as-title" x="24" y="33" fill="${theme.title}" font-family="${FONT_TEXT}" font-size="16" font-weight="600" letter-spacing="-0.3">${headerTitle}</text>`,
    `<text class="as-muted" x="471" y="32" text-anchor="end" fill="${theme.textMuted}" font-family="${FONT_TEXT}" font-size="12" font-weight="400" letter-spacing="-0.12">${escapeXml(rightHeader)}</text>`,
    `<line class="as-line" x1="24" y1="47" x2="471" y2="47" stroke="${theme.border}" stroke-width="1"/>`,
    columns[0] ?? '',
    `<line class="as-line" x1="247.5" y1="62" x2="247.5" y2="171" stroke="${theme.border}" stroke-width="1"/>`,
    columns[1] ?? '',
  ].join('')
}

/**
 * Mode A: Store Product Sheet (1 app) & Quiet Split Card (2 apps).
 */
export function renderSpotlightCard(
  summary: PortfolioSummary,
  options: RenderLayoutOptions
): string {
  const { theme, darkTheme, isAuto, title } = options
  const firstApp = summary.apps[0]
  if (!firstApp) return ''
  const secondApp = summary.apps[1]

  const iconSize = secondApp ? 50 : 68
  const body = secondApp
    ? renderTwoAppSplit([firstApp, secondApp], summary, options)
    : renderSingleAppSheet(firstApp, summary, options)

  const storeLabel = resolveStoreKind(summary.store) === 'playstore' ? 'Google Play' : 'App Store'
  const displayOwner = title ?? summary.developerName
  const ariaLabel = escapeXml(
    `${displayOwner} ${storeLabel} portfolio — ${summary.totalApps} shipped ${summary.totalApps === 1 ? 'app' : 'apps'}`
  )

  return [
    `<svg width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ariaLabel}">`,
    `<title>${ariaLabel}</title>`,
    isAuto ? buildAutoThemeStyle(theme, darkTheme) : '',
    `<defs>${buildProductShadowDef()}${buildSquircleClipDef(iconSize)}</defs>`,
    renderCardShell(theme),
    body,
    '</svg>',
  ].join('')
}
