import type { PortfolioSummary } from '@/services/itunes/aggregator'
import type { HideOption } from '@/services/itunes/schema'
import { resolveTheme, type ThemeName } from '@/themes'
import { renderErrorCard } from './renderErrorCard'
import { renderPortfolioDockCard } from './renderPortfolioDock'
import { renderSpotlightCard } from './renderSpotlight'

export interface RenderCardOptions {
  theme?: ThemeName | string
  /** Optional explicit color scheme override for adaptive themes (`auto`, `transparent`) */
  colorScheme?: 'auto' | 'light' | 'dark'
  title?: string
  hide?: HideOption[]
  /**
   * Defaults to `false` to enforce Guardrail #1 (no external `<image href="https://...">` in README SVGs).
   * Only set to `true` for live client-side browser preview in the static Playground.
   */
  allowExternalIcons?: boolean
}

/**
 * Pure TypeScript adaptive 495x195 SVG card renderer.
 * - 0 apps: Error fallback card
 * - 1–2 apps: Mode A (Spotlight Layout)
 * - 3+ apps: Mode B (Portfolio Dock Layout)
 */
export function renderCard(summary: PortfolioSummary, options: RenderCardOptions = {}): string {
  if (summary.totalApps === 0 || summary.apps.length === 0) {
    const stores = summary.countriesQueried.map(c => c.toUpperCase()).join(', ') || 'US'
    return renderErrorCard({
      theme: options.theme,
      title: 'No App Store Apps Found',
      message: `Could not find any software apps in storefronts: ${stores}.`,
      hint: 'If your app is regional (e.g. Korea), set countries: kr,us in your workflow.',
    })
  }

  const resolved = resolveTheme(options.theme)
  const scheme = options.colorScheme ?? 'auto'
  const effectiveTheme =
    scheme === 'dark' && resolved.darkTheme ? resolved.darkTheme : resolved.theme
  const effectiveDarkTheme = scheme === 'auto' ? resolved.darkTheme : undefined
  const hide = new Set<HideOption>(options.hide ?? [])
  const layoutOptions = {
    theme: effectiveTheme,
    darkTheme: effectiveDarkTheme,
    isAuto: Boolean(effectiveDarkTheme),
    title: options.title,
    hide,
    allowExternalIcons: options.allowExternalIcons ?? false,
  }

  if (summary.apps.length <= 2) {
    return renderSpotlightCard(summary, layoutOptions)
  }

  return renderPortfolioDockCard(summary, layoutOptions)
}
