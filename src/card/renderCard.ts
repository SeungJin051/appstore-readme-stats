import type { HideOption } from '@/services/itunes/schema'
import { resolveStoreKind, type PortfolioSummary } from '@/services/types'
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
   * Opt-in Google Play download count display. Defaults to `false` so Google Play cards stay
   * 100% symmetrical with Apple App Store cards by default.
   */
  showDownloads?: boolean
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
  const store = resolveStoreKind(summary.store)

  if (summary.totalApps === 0 || summary.apps.length === 0) {
    const stores = summary.countriesQueried.map(c => c.toUpperCase()).join(', ') || 'US'
    return renderErrorCard({
      store,
      theme: options.theme,
      colorScheme: options.colorScheme,
      title:
        store === 'unified'
          ? 'No Mobile Store Apps Found'
          : store === 'playstore'
            ? 'No Google Play Apps Found'
            : 'No App Store Apps Found',
      message: `No apps found in: ${stores}.`,
      hint:
        store === 'unified'
          ? 'Verify App Store and Google Play inputs.'
          : store === 'playstore'
            ? 'Verify play_developer, play_apps, and play_country.'
            : 'For regional apps, set countries: kr,us.',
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
    showDownloads: options.showDownloads ?? false,
    allowExternalIcons: options.allowExternalIcons ?? false,
  }

  if (summary.apps.length <= 2) {
    return renderSpotlightCard(summary, layoutOptions)
  }

  return renderPortfolioDockCard(summary, layoutOptions)
}
