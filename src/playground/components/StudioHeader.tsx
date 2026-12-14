import type { PlaygroundCopy, PlaygroundLang } from '../i18n'
import { REPO_URL } from '../snippets'

export type KitPresetMode = 'mobile-kit' | 'all-dev' | 'store-only'

export interface StudioHeaderProps {
  t: PlaygroundCopy
  lang: PlaygroundLang
  activeKitPreset: KitPresetMode | null
  onSelectKitPreset: (mode: KitPresetMode) => void
  onToggleLang: () => void
  onJumpToSetup: () => void
}

export function StudioHeader({
  t,
  lang,
  activeKitPreset,
  onSelectKitPreset,
  onToggleLang,
  onJumpToSetup,
}: StudioHeaderProps) {
  return (
    <header className="studio-nav sticky top-0 z-30">
      <div className="mx-auto max-w-[1360px] h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        <a
          href="#studio"
          className="inline-flex items-center gap-2.5 text-[#1d1d1f] no-underline shrink-0"
        >
          <svg width="24" height="24" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path
              d="M 17.92,1 L 46.08,1 C 57.3,1 63,6.7 63,17.92 L 63,46.08 C 63,57.3 57.3,63 46.08,63 L 17.92,63 C 6.7,63 1,57.3 1,46.08 L 1,17.92 C 1,6.7 6.7,1 17.92,1 Z"
              fill="#1d1d1f"
            />
            <path
              d="M 19 46 L 32 17 L 45 46"
              stroke="#ffffff"
              strokeWidth="5.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 25.5 37.5 H 38.5"
              stroke="#ffffff"
              strokeWidth="4.8"
              strokeLinecap="round"
              strokeOpacity="0.72"
            />
          </svg>
          <span className="font-display text-[16px] font-semibold tracking-[-0.3px] whitespace-nowrap">
            appstore-readme-stats
          </span>
        </a>

        {/* Center Kit Mode Segmented Switcher */}
        <div className="hidden md:flex items-center">
          <div className="apple-segmented" role="group" aria-label="Kit presets">
            <button
              type="button"
              id="kit-preset-mobile"
              aria-pressed={activeKitPreset === 'mobile-kit'}
              onClick={() => onSelectKitPreset('mobile-kit')}
              className={`apple-segmented-btn ${activeKitPreset === 'mobile-kit' ? 'apple-segmented-btn-active' : ''}`}
            >
              {t.kitPresetMobileKit}
            </button>
            <button
              type="button"
              id="kit-preset-all-dev"
              aria-pressed={activeKitPreset === 'all-dev'}
              onClick={() => onSelectKitPreset('all-dev')}
              className={`apple-segmented-btn ${activeKitPreset === 'all-dev' ? 'apple-segmented-btn-active' : ''}`}
            >
              {t.kitPresetAllDev}
            </button>
            <button
              type="button"
              id="kit-preset-store-only"
              aria-pressed={activeKitPreset === 'store-only'}
              onClick={() => onSelectKitPreset('store-only')}
              className={`apple-segmented-btn ${activeKitPreset === 'store-only' ? 'apple-segmented-btn-active' : ''}`}
            >
              {t.kitPresetStoreOnly}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            id="lang-toggle"
            onClick={onToggleLang}
            className="btn-secondary-pill !px-3 !py-1.5 !text-[12px]"
          >
            {lang === 'en' ? '한국어' : 'English'}
          </button>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex btn-secondary-pill !px-3 !py-1.5 !text-[12px]"
          >
            {t.ctaGitHub} ↗
          </a>
          <button
            type="button"
            id="jump-to-setup"
            onClick={onJumpToSetup}
            className="btn-primary-pill !px-3.5 !py-1.5 !text-[12.5px]"
          >
            {t.jumpToSetup}
          </button>
        </div>
      </div>
    </header>
  )
}
