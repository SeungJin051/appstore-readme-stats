import type { ThemeName } from '@/themes'
import type { PlaygroundCopy } from '../i18n'
import type { AppLinkEntry, CardLinkTarget, GitHubQuickLinks } from '../snippets'
import { IosSwitch } from './IosSwitch'

export type ReadmeTab = 'markdown' | 'picture' | 'side-by-side'

export interface SetupSectionProps {
  t: PlaygroundCopy
  quickLinks: GitHubQuickLinks
  workflowYaml: string
  activeReadmeCode: string
  readmeTab: ReadmeTab
  workflowThemes: ThemeName[]
  includeStoreCards: boolean
  cardLinkTarget: CardLinkTarget
  includeAppLinks: boolean
  effectiveCountries: string[]
  appStoreChipLinks: AppLinkEntry[]
  onSelectReadmeTab: (tab: ReadmeTab) => void
  onSelectCardLinkTarget: (target: CardLinkTarget) => void
  onToggleIncludeAppLinks: () => void
  onChangeAppCountryOverride: (trackId: string, country: string) => void
  onCopy: (text: string, label: string) => void
}

export function SetupSection({
  t,
  quickLinks,
  workflowYaml,
  activeReadmeCode,
  readmeTab,
  workflowThemes,
  includeStoreCards,
  cardLinkTarget,
  includeAppLinks,
  effectiveCountries,
  appStoreChipLinks,
  onSelectReadmeTab,
  onSelectCardLinkTarget,
  onToggleIncludeAppLinks,
  onChangeAppCountryOverride,
  onCopy,
}: SetupSectionProps) {
  return (
    <section id="install" className="border-t border-black/[0.08] bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <h2 className="font-display text-[26px] sm:text-[32px] font-semibold leading-[1.15] tracking-[-0.4px] text-[#1d1d1f]">
              {t.installTitle}
            </h2>
            <p className="mt-1 text-[14.5px] text-[#6e6e73]">{t.installSubtitle}</p>
          </div>
          {!quickLinks.isReady && (
            <p className="text-[12.5px] text-[#0066cc] font-medium">{t.usernameReminder}</p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Step 1: Workflow YAML (Left Column) */}
          <div className="studio-panel p-5 sm:p-6 flex flex-col gap-4">
            <div>
              <h3 className="text-[16px] font-semibold text-[#1d1d1f]">{t.step1Title}</h3>
              <p className="mt-1 text-[13px] text-[#6e6e73] leading-relaxed">{t.step1Desc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {quickLinks.isReady ? (
                <a
                  href={quickLinks.createWorkflowUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary-pill"
                >
                  {t.step1Link}
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  title={t.usernameReminder}
                  className="btn-primary-pill"
                >
                  {t.step1Link}
                </button>
              )}
              <button
                type="button"
                id="copy-workflow"
                onClick={() => onCopy(workflowYaml, 'Workflow YAML')}
                className="btn-secondary-pill"
              >
                {t.copyYaml}
              </button>
            </div>
            <pre className="code-scroll m-0 flex-1 overflow-x-auto rounded-[12px] bg-[#161b22] p-4 font-mono text-[12px] leading-relaxed text-[#e6edf3]">
              <code>{workflowYaml}</code>
            </pre>
          </div>

          {/* Right Column: Step 2 (Top) -> Step 3 (Bottom) for natural 1 -> 2 -> 3 reading order */}
          <div className="flex flex-col gap-6">
            {/* Step 2: Run & Permissions */}
            <div className="studio-panel p-5 sm:p-6 flex flex-col gap-3">
              <div className="space-y-1.5">
                <h3 className="text-[16px] font-semibold text-[#1d1d1f]">{t.step2Title}</h3>
                <p className="text-[13px] text-[#6e6e73] leading-relaxed">{t.step2Desc}</p>
                <p className="text-[12px] text-[#6e6e73] leading-relaxed">{t.step2Note}</p>
              </div>
              {quickLinks.isReady && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={quickLinks.actionsTabUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary-pill !text-[12px]"
                  >
                    {t.step2ActionsLink}
                  </a>
                  <a
                    href={quickLinks.permissionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary-pill !text-[12px]"
                  >
                    {t.step2PermsLink}
                  </a>
                </div>
              )}
            </div>

            {/* Step 3: README Embed */}
            <div className="studio-panel p-5 sm:p-6 flex-1 flex flex-col gap-4">
              <div>
                <h3 className="text-[16px] font-semibold text-[#1d1d1f]">{t.step3Title}</h3>
                <p className="mt-1 text-[13px] text-[#6e6e73] leading-relaxed">{t.step3Desc}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  id="copy-readme"
                  onClick={() => onCopy(activeReadmeCode, 'README snippet')}
                  className="btn-primary-pill"
                >
                  {t.copySnippet}
                </button>
                {quickLinks.isReady && (
                  <a
                    href={quickLinks.editReadmeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary-pill"
                  >
                    {t.step3Link}
                  </a>
                )}
              </div>

              {/* Embed Mode Segmented Control */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="apple-segmented" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    id="tab-markdown"
                    aria-selected={readmeTab === 'markdown'}
                    onClick={() => onSelectReadmeTab('markdown')}
                    className={`apple-segmented-btn !text-[12px] ${readmeTab === 'markdown' ? 'apple-segmented-btn-active' : ''}`}
                  >
                    {t.tabMarkdown}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-picture"
                    aria-selected={readmeTab === 'picture'}
                    onClick={() => onSelectReadmeTab('picture')}
                    className={`apple-segmented-btn !text-[12px] ${readmeTab === 'picture' ? 'apple-segmented-btn-active' : ''}`}
                  >
                    {t.tabPicture}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-side-by-side"
                    aria-selected={readmeTab === 'side-by-side'}
                    onClick={() => onSelectReadmeTab('side-by-side')}
                    className={`apple-segmented-btn !text-[12px] ${readmeTab === 'side-by-side' ? 'apple-segmented-btn-active' : ''}`}
                  >
                    {t.tabSideBySide}
                  </button>
                </div>
              </div>

              {readmeTab === 'picture' && (
                <p className="rounded-[10px] bg-[#0066cc]/[0.07] px-3 py-2 text-[12px] text-[#0055b3]">
                  {t.pictureWorkflowWarning(workflowThemes.join(','))}
                </p>
              )}

              {includeStoreCards && (
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#6e6e73]">
                  <div className="flex items-center gap-1.5">
                    <span>{t.cardLinkLabel}</span>
                    <button
                      type="button"
                      onClick={() => onSelectCardLinkTarget('repo')}
                      className={`option-chip px-2.5 py-0.5 !text-[11.5px] ${cardLinkTarget === 'repo' ? 'option-chip-selected' : ''}`}
                    >
                      {t.cardLinkRepo}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCardLinkTarget('appstore')}
                      className={`option-chip px-2.5 py-0.5 !text-[11.5px] ${cardLinkTarget === 'appstore' ? 'option-chip-selected' : ''}`}
                    >
                      {t.cardLinkAppStore}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 ml-auto">
                    <span>{t.includeAppLinksLabel}</span>
                    <IosSwitch
                      id="include-app-links"
                      checked={includeAppLinks}
                      label={t.includeAppLinksLabel}
                      onToggle={onToggleIncludeAppLinks}
                    />
                  </div>
                </div>
              )}

              {includeStoreCards &&
                includeAppLinks &&
                effectiveCountries.length > 1 &&
                appStoreChipLinks.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6e6e73]">
                    <span>{t.appLinkStoreLabel}</span>
                    {appStoreChipLinks.map(entry => (
                      <label
                        key={entry.trackId}
                        className="inline-flex items-center gap-1 rounded-[8px] border border-black/[0.12] px-2 py-0.5"
                      >
                        <span className="max-w-[110px] truncate text-[#1d1d1f]">{entry.label}</span>
                        <select
                          value={entry.country}
                          onChange={e => onChangeAppCountryOverride(entry.trackId, e.target.value)}
                          className="bg-transparent font-mono text-[11px] uppercase text-[#0066cc] outline-none cursor-pointer"
                        >
                          {effectiveCountries.map(code => (
                            <option key={code} value={code}>
                              {code}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}

              <pre className="code-scroll m-0 flex-1 overflow-x-auto rounded-[12px] bg-[#161b22] p-4 font-mono text-[12px] leading-relaxed text-[#e6edf3]">
                <code>{activeReadmeCode}</code>
              </pre>
            </div>
          </div>
        </div>

        {/* Compact Collapsible FAQ */}
        <div className="mt-10 studio-panel p-5 sm:p-6">
          <h3 className="text-[15.5px] font-semibold text-[#1d1d1f] mb-3">{t.faqTitle}</h3>
          <div className="divide-y divide-black/[0.07]">
            {t.faqs.map(faq => (
              <details key={faq.q} className="py-3 first:pt-0 last:pb-0 group">
                <summary className="cursor-pointer select-none list-none flex items-center justify-between gap-4 text-[13.5px] font-medium text-[#1d1d1f]">
                  <span>{faq.q}</span>
                  <span
                    aria-hidden="true"
                    className="text-[#6e6e73] text-[12px] transition-transform group-open:rotate-180"
                  >
                    ▾
                  </span>
                </summary>
                <p className="mt-2 text-[13px] leading-relaxed text-[#6e6e73]">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
