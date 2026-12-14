import { getThemeLabel, THEME_NAMES, THEMES, type ThemeName } from '@/themes'
import type { PlaygroundCopy, PlaygroundLang } from '../i18n'
import { SAMPLE_PRESETS, type SamplePreset } from '../presets'
import type { AppLinkEntry } from '../snippets'
import { IosSwitch } from './IosSwitch'

export type BackdropMode = 'light' | 'dark'

export interface BentoPreviewCanvasProps {
  t: PlaygroundCopy
  lang: PlaygroundLang
  selectedTheme: ThemeName
  backdrop: BackdropMode
  headerPreviewSvg: string | null
  bentoGridRows: Array<Array<{ id: string; svg: string }>>
  wideStageCards: Array<{ id: string; svg: string }>
  hasAnyActiveModule: boolean
  isSingleNarrowCard: boolean
  includeStoreCards: boolean
  includeAppLinks: boolean
  previewAppLinks: AppLinkEntry[]
  hasAnyExplicitInput: boolean
  hasValidPlayIds: boolean
  hasCustomWebWithoutImage: boolean
  activePresetId: string
  simulateColdStart: boolean
  onSelectTheme: (theme: ThemeName) => void
  onChangeBackdrop: (mode: BackdropMode) => void
  onSelectSamplePreset: (preset: SamplePreset) => void
  onToggleColdStart: () => void
}

export function BentoPreviewCanvas({
  t,
  lang,
  selectedTheme,
  backdrop,
  headerPreviewSvg,
  bentoGridRows,
  wideStageCards,
  hasAnyActiveModule,
  isSingleNarrowCard,
  includeStoreCards,
  includeAppLinks,
  previewAppLinks,
  hasAnyExplicitInput,
  hasValidPlayIds,
  hasCustomWebWithoutImage,
  activePresetId,
  simulateColdStart,
  onSelectTheme,
  onChangeBackdrop,
  onSelectSamplePreset,
  onToggleColdStart,
}: BentoPreviewCanvasProps) {
  return (
    <div className="lg:sticky lg:top-[72px] flex flex-col gap-3">
      <div className="studio-panel overflow-hidden">
        {/* Inline Canvas Toolbar: Theme Swatches + Light/Dark README Surface Switch */}
        <div className="px-4 sm:px-5 py-3 border-b border-black/[0.07] bg-white flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {THEME_NAMES.map(themeName => {
              const selected = selectedTheme === themeName
              const swatchBg =
                themeName === 'auto'
                  ? 'linear-gradient(135deg, #ffffff 50%, #0D1117 50%)'
                  : themeName === 'transparent'
                    ? 'repeating-conic-gradient(#d1d5db 0% 25%, #ffffff 0% 50%) 50% / 6px 6px'
                    : THEMES[themeName].bg
              return (
                <button
                  key={themeName}
                  type="button"
                  id={`theme-${themeName}`}
                  aria-pressed={selected}
                  onClick={() => onSelectTheme(themeName)}
                  className={`option-chip inline-flex items-center gap-1.5 px-2.5 py-1 !text-[12px] ${selected ? 'option-chip-selected' : ''}`}
                >
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                    style={{ background: swatchBg }}
                  />
                  <span>{getThemeLabel(themeName)}</span>
                </button>
              )
            })}
          </div>

          <div className="apple-segmented shrink-0" role="group" aria-label={t.previewSurfaceLabel}>
            <button
              type="button"
              id="surface-light"
              aria-pressed={backdrop === 'light'}
              onClick={() => onChangeBackdrop('light')}
              className={`apple-segmented-btn !text-[11.5px] !px-3 !py-1 ${backdrop === 'light' ? 'apple-segmented-btn-active' : ''}`}
            >
              {t.surfaceLight}
            </button>
            <button
              type="button"
              id="surface-dark"
              aria-pressed={backdrop === 'dark'}
              onClick={() => onChangeBackdrop('dark')}
              className={`apple-segmented-btn !text-[11.5px] !px-3 !py-1 ${backdrop === 'dark' ? 'apple-segmented-btn-active' : ''}`}
            >
              {t.surfaceDark}
            </button>
          </div>
        </div>

        {/* Live True-Scale Bento Preview Stage */}
        <div
          className="px-4 sm:px-6 py-6 sm:py-8 flex flex-col items-center justify-center gap-3 transition-colors duration-200 min-h-[340px]"
          style={{
            backgroundColor: backdrop === 'dark' ? '#0D1117' : '#f5f5f7',
          }}
        >
          {!hasAnyActiveModule && (
            <p className="text-[13.5px] text-[#6e6e73] py-12 text-center">{t.emptyKitHint}</p>
          )}

          {headerPreviewSvg && (
            <div
              className="svg-stage w-full max-w-[868px]"
              dangerouslySetInnerHTML={{ __html: headerPreviewSvg }}
            />
          )}

          {bentoGridRows.map(row => {
            const rowKey = row.map(card => card.id).join('+')
            if (row.length === 1) {
              const card = row[0]!
              return (
                <div
                  key={rowKey}
                  className={
                    isSingleNarrowCard ? 'w-full max-w-[495px]' : 'w-full md:max-w-[428px]'
                  }
                >
                  <div
                    className="svg-stage w-full"
                    dangerouslySetInnerHTML={{ __html: card.svg }}
                  />
                </div>
              )
            }

            return (
              <div
                key={rowKey}
                className="w-full max-w-[868px] grid grid-cols-1 md:grid-cols-2 gap-3 items-start"
              >
                {row.map(card => (
                  <div
                    key={card.id}
                    className="svg-stage w-full"
                    dangerouslySetInnerHTML={{ __html: card.svg }}
                  />
                ))}
              </div>
            )
          })}

          {wideStageCards.map(card => (
            <div
              key={card.id}
              className="svg-stage w-full max-w-[868px]"
              dangerouslySetInnerHTML={{ __html: card.svg }}
            />
          ))}

          {includeStoreCards && includeAppLinks && previewAppLinks.length > 0 && (
            <div className="mt-1 w-full max-w-[868px] flex flex-wrap items-center justify-center gap-1.5">
              {previewAppLinks.map(entry => (
                <a
                  key={entry.url}
                  href={entry.url}
                  target="_blank"
                  rel="noreferrer"
                  className="no-underline"
                >
                  <kbd
                    className="inline-flex items-center rounded-[6px] border px-2 py-[3px] font-mono text-[11px] leading-[1.2] transition-opacity hover:opacity-80"
                    style={{
                      backgroundColor: backdrop === 'dark' ? '#161b22' : '#f6f8fa',
                      borderColor: backdrop === 'dark' ? '#30363d' : '#d0d7de',
                      color: backdrop === 'dark' ? '#e6edf3' : '#1f2328',
                    }}
                  >
                    {entry.label} ↗
                  </kbd>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Compact Canvas Footer Bar */}
        <div className="px-4 sm:px-5 py-3 border-t border-black/[0.07] bg-white flex flex-wrap items-center justify-between gap-3">
          {includeStoreCards && !hasAnyExplicitInput ? (
            <div className="flex items-center gap-2">
              <label
                htmlFor="sample-preset-select"
                className="text-[12px] font-medium text-[#6e6e73]"
              >
                {lang === 'ko' ? '스토어 예시' : 'Store Sample'}
              </label>
              <select
                id="sample-preset-select"
                value={activePresetId}
                onChange={e => {
                  const next = SAMPLE_PRESETS.find(p => p.id === e.target.value)
                  if (next) onSelectSamplePreset(next)
                }}
                className="h-[30px] rounded-[8px] border border-black/[0.14] bg-[#fafafc] px-2.5 text-[12px] font-medium text-[#1d1d1f] outline-none cursor-pointer"
              >
                {SAMPLE_PRESETS.map(preset => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="text-[12px] text-[#6e6e73]">{t.heroCaption}</span>
          )}

          {includeStoreCards && (
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-[#6e6e73]">{t.coldStartTitle}</span>
              <IosSwitch
                id="cold-start-toggle"
                checked={simulateColdStart}
                label={t.coldStartTitle}
                onToggle={onToggleColdStart}
              />
            </div>
          )}
        </div>
      </div>

      {includeStoreCards && hasValidPlayIds && (
        <p role="note" className="text-[12px] text-[#6e6e73] px-1">
          {t.playCorsNotice}
        </p>
      )}
      {hasCustomWebWithoutImage && (
        <p role="note" className="text-[12px] text-[#6e6e73] px-1">
          {lang === 'ko'
            ? '무서버 미리보기 안내: 브라우저 CORS 제한으로 웹 사이트 OG 이미지/제목은 GitHub Action 첫 실행 시 자동 수집됩니다 (미리보기에서 바로 보려면 "URL :: 제목 :: 설명 :: 이미지URL" 형식을 입력하세요).'
            : 'Zero-server preview: browsers block cross-origin HTML scraping, so live og:image, title, and description are auto-fetched by GitHub Actions on run (or append ":: Title :: Desc :: ImageURL" to preview immediately).'}
        </p>
      )}
    </div>
  )
}
