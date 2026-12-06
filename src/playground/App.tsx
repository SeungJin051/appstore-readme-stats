import { useEffect, useMemo, useState } from 'react'
import { renderCard } from '@/card/renderCard'
import type { PortfolioSummary } from '@/services/itunes/aggregator'
import { HIDE_OPTIONS, type HideOption } from '@/services/itunes/schema'
import { parseAppStoreInput } from '@/shared/urlParser'
import { THEME_NAMES, THEMES, type ThemeName } from '@/themes'
import { lookupPortfolioInBrowser } from './liveLookup'
import { SAMPLE_PRESETS } from './presets'
import {
  generateReadmeMarkdownSnippet,
  generateReadmePictureSnippet,
  generateWorkflowYaml,
  REPO_URL,
} from './snippets'

const THEME_LABELS: Record<ThemeName, string> = {
  'apple-light': 'Apple Light',
  'apple-dark': 'Apple Dark',
  'github-dark': 'GitHub Dark',
  transparent: 'Transparent',
}

const POPULAR_COUNTRIES = ['us', 'kr', 'jp', 'gb', 'de', 'ca'] as const

type BackdropMode = 'light' | 'dark'
type ReadmeTab = 'picture' | 'markdown'

export function App() {
  const [urlInput, setUrlInput] = useState('')
  const [githubUsername, setGithubUsername] = useState('')
  const [targetBranch, setTargetBranch] = useState('appstore-stats')
  const [customTitle, setCustomTitle] = useState('')
  const [selectedTheme, setSelectedTheme] = useState<ThemeName>('apple-light')
  const [backdrop, setBackdrop] = useState<BackdropMode>('light')
  const [hideOptions, setHideOptions] = useState<HideOption[]>([])
  const [manualCountries, setManualCountries] = useState<string[]>(['kr', 'us'])
  const [simulateColdStart, setSimulateColdStart] = useState(false)
  const [activePresetId, setActivePresetId] = useState<string>(SAMPLE_PRESETS[0]!.id)
  const [readmeTab, setReadmeTab] = useState<ReadmeTab>('picture')

  // Live iTunes lookup state keyed by query so we never call setState synchronously inside useEffect
  const [lookupState, setLookupState] = useState<{
    key: string
    status: 'loaded' | 'error'
    summary: PortfolioSummary | null
    error: string
  } | null>(null)

  // Copy toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const parsedInput = useMemo(() => parseAppStoreInput(urlInput), [urlInput])

  const effectiveCountries = useMemo(() => {
    const merged: string[] = []
    for (const c of [...parsedInput.countries, ...manualCountries]) {
      const normalized = c.toLowerCase()
      if (/^[a-z]{2}$/.test(normalized) && !merged.includes(normalized) && merged.length < 5) {
        merged.push(normalized)
      }
    }
    return merged.length > 0 ? merged : ['us']
  }, [parsedInput.countries, manualCountries])

  const hasValidLiveIds = Boolean(parsedInput.artistId) || parsedInput.apps.length > 0

  const lookupKey = useMemo(
    () =>
      hasValidLiveIds
        ? JSON.stringify({
            artistId: parsedInput.artistId ?? '',
            apps: parsedInput.apps,
            countries: effectiveCountries,
          })
        : '',
    [hasValidLiveIds, parsedInput.artistId, parsedInput.apps, effectiveCountries]
  )

  // Debounced live browser lookup (350ms) when user pastes App Store URLs
  useEffect(() => {
    if (!lookupKey) {
      return
    }

    let cancelled = false
    const timer = window.setTimeout(() => {
      lookupPortfolioInBrowser({
        artistId: parsedInput.artistId,
        apps: parsedInput.apps,
        countries: effectiveCountries,
      })
        .then(summary => {
          if (cancelled) return
          setLookupState({ key: lookupKey, status: 'loaded', summary, error: '' })
        })
        .catch(err => {
          if (cancelled) return
          setLookupState({
            key: lookupKey,
            status: 'error',
            summary: null,
            error: err instanceof Error ? err.message : 'Live lookup failed',
          })
        })
    }, 350)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [lookupKey, parsedInput.artistId, parsedInput.apps, effectiveCountries])

  const activeLookup = lookupKey && lookupState?.key === lookupKey ? lookupState : null
  const lookupStatus: 'idle' | 'loading' | 'loaded' | 'error' = !lookupKey
    ? 'idle'
    : activeLookup
      ? activeLookup.status
      : 'loading'
  const liveSummary = activeLookup?.summary ?? null
  const lookupError = activeLookup?.error ?? ''

  const activePreset = useMemo(
    () => SAMPLE_PRESETS.find(p => p.id === activePresetId) ?? SAMPLE_PRESETS[0]!,
    [activePresetId]
  )

  const previewSummary = useMemo<PortfolioSummary>(() => {
    const base = hasValidLiveIds && liveSummary ? liveSummary : activePreset.summary
    if (!simulateColdStart) {
      return base
    }
    return {
      ...base,
      totalRatings: 2,
      weightedRating: 0,
      apps: base.apps.map(app => ({ ...app, totalRatings: 1, weightedRating: 0 })),
    }
  }, [hasValidLiveIds, liveSummary, activePreset.summary, simulateColdStart])

  const previewSvg = useMemo(
    () =>
      renderCard(previewSummary, {
        theme: selectedTheme,
        title: customTitle.trim() || undefined,
        hide: hideOptions,
        allowExternalIcons: true,
      }),
    [previewSummary, selectedTheme, customTitle, hideOptions]
  )

  const workflowThemes = useMemo<ThemeName[]>(() => {
    if (selectedTheme === 'apple-dark') return ['apple-light', 'apple-dark']
    if (selectedTheme === 'transparent') return ['transparent', 'github-dark']
    return ['apple-light', 'github-dark']
  }, [selectedTheme])

  const snippetConfig = useMemo(
    () => ({
      githubUsername,
      artistId: parsedInput.artistId,
      apps: parsedInput.apps,
      countries: effectiveCountries,
      themes: workflowThemes,
      title: customTitle.trim() || undefined,
      hide: hideOptions,
      targetBranch,
    }),
    [
      githubUsername,
      parsedInput.artistId,
      parsedInput.apps,
      effectiveCountries,
      workflowThemes,
      customTitle,
      hideOptions,
      targetBranch,
    ]
  )

  const workflowYaml = useMemo(() => generateWorkflowYaml(snippetConfig), [snippetConfig])
  const readmeHtml = useMemo(() => generateReadmePictureSnippet(snippetConfig), [snippetConfig])
  const readmeMd = useMemo(
    () => generateReadmeMarkdownSnippet(snippetConfig, selectedTheme),
    [snippetConfig, selectedTheme]
  )

  const layoutModeLabel =
    previewSummary.totalApps === 0
      ? 'Fallback Status'
      : previewSummary.totalApps <= 2
        ? `Mode A · Spotlight (${previewSummary.totalApps} ${previewSummary.totalApps === 1 ? 'app' : 'apps'})`
        : `Mode B · Portfolio Dock (${previewSummary.totalApps} apps)`

  function handleSelectTheme(theme: ThemeName) {
    setSelectedTheme(theme)
    setBackdrop(theme === 'apple-dark' || theme === 'github-dark' ? 'dark' : 'light')
  }

  function toggleHideOption(opt: HideOption) {
    setHideOptions(prev =>
      prev.includes(opt) ? prev.filter(item => item !== opt) : [...prev, opt]
    )
  }

  function toggleCountry(code: string) {
    setManualCountries(prev => {
      if (prev.includes(code)) {
        const next = prev.filter(c => c !== code)
        return next.length > 0 ? next : ['us']
      }
      if (prev.length >= 5) return prev
      return [...prev, code]
    })
  }

  async function copyToClipboard(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text)
      setToastMessage(`${label} copied`)
      window.setTimeout(() => {
        setToastMessage(current => (current === `${label} copied` ? null : current))
      }, 4200)
    } catch {
      setToastMessage('Copy failed — please copy manually from the code box')
    }
  }

  function handleDownloadSvg() {
    const blob = new Blob([previewSvg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `appstore-${selectedTheme}.svg`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal Header */}
      <header className="border-b border-black/8 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 h-14 flex items-center justify-between">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2.5 text-[#1D1D1F] no-underline group"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#007AFF] text-white text-sm font-bold shadow-xs">
              A
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.015em]">
              appstore-readme-stats
            </span>
          </a>

          <nav className="flex items-center gap-4 text-sm">
            <a
              href={`${REPO_URL}/blob/main/README.ko.md`}
              target="_blank"
              rel="noreferrer"
              className="text-[#6E6E73] hover:text-[#1D1D1F] transition-colors"
            >
              한국어
            </a>
            <a
              href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline text-[#6E6E73] hover:text-[#1D1D1F] transition-colors"
            >
              Add a Theme
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1D1D1F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3A3A3C] transition-colors"
            >
              <span>Star on GitHub</span>
              <span aria-hidden="true">★</span>
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl px-5 sm:px-8 py-10 sm:py-14 flex-1">
        {/* Editorial Intro */}
        <section className="max-w-2xl mb-10">
          <h1 className="text-3xl sm:text-[40px] font-bold tracking-[-0.03em] leading-[1.12] text-[#1D1D1F]">
            Showcase your shipped App Store portfolio on GitHub.
          </h1>
          <p className="mt-3.5 text-[15px] sm:text-base leading-relaxed text-[#6E6E73]">
            Paste your App Store links to preview your adaptive{' '}
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-[13px] font-medium text-[#1D1D1F]">
              495×195
            </code>{' '}
            card and generate a zero-server GitHub Action workflow. Runs in your own repository — no
            external server, no API keys, zero downtime.
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Column: Controls */}
          <section className="lg:col-span-5 space-y-6" aria-label="Card configuration">
            {/* URL Smart Parser */}
            <div className="studio-card p-5 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="appstore-urls"
                  className="text-sm font-semibold text-[#1D1D1F] tracking-[-0.01em]"
                >
                  App Store URLs or IDs
                </label>
                <span className="text-xs text-[#6E6E73]">Apps &amp; developer pages</span>
              </div>

              <textarea
                id="appstore-urls"
                rows={3}
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
                placeholder={
                  'https://apps.apple.com/kr/app/kakaotalk/id362057947\nhttps://apps.apple.com/us/developer/your-name/id123456789'
                }
                className="studio-input px-3.5 py-2.5 font-mono text-[12.5px] resize-y"
              />

              {/* Parsed token indicators */}
              {hasValidLiveIds ? (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {parsedInput.artistId && (
                    <span className="rounded-full bg-[#007AFF]/10 text-[#007AFF] px-2.5 py-0.5 font-medium">
                      Artist #{parsedInput.artistId}
                    </span>
                  )}
                  {parsedInput.apps.map(id => (
                    <span
                      key={id}
                      className="rounded-full bg-black/5 text-[#1D1D1F] px-2.5 py-0.5 font-mono"
                    >
                      App #{id}
                    </span>
                  ))}
                  {lookupStatus === 'loading' && (
                    <span className="text-[#6E6E73] ml-1">Fetching App Store data…</span>
                  )}
                  {lookupStatus === 'loaded' && liveSummary && (
                    <span className="text-[#1D7F38] font-medium ml-1">
                      Live: {liveSummary.totalApps} {liveSummary.totalApps === 1 ? 'app' : 'apps'}
                    </span>
                  )}
                  {lookupStatus === 'error' && (
                    <span className="text-[#D70015] ml-1">{lookupError}</span>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[#6E6E73]">
                    Previewing a sample portfolio. Switch presets to inspect adaptive layouts:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SAMPLE_PRESETS.map(preset => {
                      const active = preset.id === activePresetId
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          id={`preset-${preset.id}`}
                          onClick={() => setActivePresetId(preset.id)}
                          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1D1D1F] text-white'
                              : 'bg-[#F2F2F7] text-[#1D1D1F] hover:bg-[#E5E5EA]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {parsedInput.unrecognized.length > 0 && (
                <p className="text-xs text-[#B25000]">
                  Ignored unrecognized input: {parsedInput.unrecognized.slice(0, 3).join(', ')}
                </p>
              )}
            </div>

            {/* GitHub & Storefronts */}
            <div className="studio-card p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="github-username"
                    className="block text-xs font-semibold text-[#1D1D1F] mb-1.5"
                  >
                    GitHub Username
                  </label>
                  <input
                    id="github-username"
                    type="text"
                    value={githubUsername}
                    onChange={e => setGithubUsername(e.target.value)}
                    placeholder="your-username"
                    className="studio-input px-3 py-2"
                  />
                </div>
                <div>
                  <label
                    htmlFor="target-branch"
                    className="block text-xs font-semibold text-[#1D1D1F] mb-1.5"
                  >
                    Output Branch
                  </label>
                  <input
                    id="target-branch"
                    type="text"
                    value={targetBranch}
                    onChange={e => setTargetBranch(e.target.value)}
                    placeholder="appstore-stats"
                    className="studio-input px-3 py-2 font-mono text-[13px]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-[#1D1D1F]">
                    Storefront Countries (max 5)
                  </span>
                  <span className="text-[11px] text-[#6E6E73]">Weighted rating merge</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_COUNTRIES.map(code => {
                    const selected = effectiveCountries.includes(code)
                    return (
                      <button
                        key={code}
                        type="button"
                        id={`country-${code}`}
                        onClick={() => toggleCountry(code)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase tracking-wide transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#007AFF] text-white'
                            : 'bg-[#F2F2F7] text-[#6E6E73] hover:text-[#1D1D1F]'
                        }`}
                      >
                        {code}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-title"
                  className="block text-xs font-semibold text-[#1D1D1F] mb-1.5"
                >
                  Custom Header Title <span className="font-normal text-[#6E6E73]">(optional)</span>
                </label>
                <input
                  id="custom-title"
                  type="text"
                  maxLength={80}
                  value={customTitle}
                  onChange={e => setCustomTitle(e.target.value)}
                  placeholder="Genie · App Store"
                  className="studio-input px-3 py-2"
                />
              </div>
            </div>

            {/* Theme & Visibility */}
            <div className="studio-card p-5 space-y-4">
              <div>
                <span className="block text-xs font-semibold text-[#1D1D1F] mb-2">
                  Preview Theme
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_NAMES.map(name => {
                    const palette = THEMES[name]
                    const active = selectedTheme === name
                    return (
                      <button
                        key={name}
                        type="button"
                        id={`theme-${name}`}
                        onClick={() => handleSelectTheme(name)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium border transition-all cursor-pointer ${
                          active
                            ? 'border-[#007AFF] bg-[#007AFF]/6 text-[#1D1D1F]'
                            : 'border-black/10 bg-white text-[#6E6E73] hover:border-black/20 hover:text-[#1D1D1F]'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-black/15 shrink-0"
                          style={{
                            background:
                              palette.bg === 'none'
                                ? 'repeating-conic-gradient(#d1d5db 0% 25%, #ffffff 0% 50%) 50% / 8px 8px'
                                : palette.bg,
                          }}
                        />
                        <span>{THEME_LABELS[name]}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="pt-1 border-t border-black/6 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="block text-xs font-semibold text-[#1D1D1F]">
                      Preview Cold-Start Defense
                    </span>
                    <span className="text-[11px] text-[#6E6E73]">
                      See how &lt; 5 reviews swap to engineering signals
                    </span>
                  </div>
                  <button
                    type="button"
                    id="toggle-cold-start"
                    role="switch"
                    aria-checked={simulateColdStart}
                    onClick={() => setSimulateColdStart(v => !v)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                      simulateColdStart ? 'bg-[#007AFF]' : 'bg-[#D1D1D6]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        simulateColdStart ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">
                    Hide Metrics
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {HIDE_OPTIONS.map(opt => {
                      const active = hideOptions.includes(opt)
                      return (
                        <button
                          key={opt}
                          type="button"
                          id={`hide-${opt}`}
                          onClick={() => toggleHideOption(opt)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1D1D1F] text-white'
                              : 'bg-[#F2F2F7] text-[#6E6E73] hover:text-[#1D1D1F]'
                          }`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column: Live Preview + 2-Step Copyable Snippets */}
          <section
            className="lg:col-span-7 space-y-6 lg:sticky lg:top-20"
            aria-label="Live preview and generated snippets"
          >
            {/* Preview Stage */}
            <div className="studio-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-black/8 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-[#1D1D1F]">Live Card Preview</span>
                  <span className="text-[#6E6E73]">· {layoutModeLabel}</span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg bg-[#F2F2F7] p-0.5 text-[11px] font-medium">
                    <button
                      type="button"
                      id="backdrop-light"
                      onClick={() => setBackdrop('light')}
                      className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                        backdrop === 'light'
                          ? 'bg-white text-[#1D1D1F] shadow-2xs'
                          : 'text-[#6E6E73]'
                      }`}
                    >
                      Light GitHub
                    </button>
                    <button
                      type="button"
                      id="backdrop-dark"
                      onClick={() => setBackdrop('dark')}
                      className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                        backdrop === 'dark'
                          ? 'bg-[#1D1D1F] text-white shadow-2xs'
                          : 'text-[#6E6E73]'
                      }`}
                    >
                      Dark GitHub
                    </button>
                  </div>

                  <button
                    type="button"
                    id="download-svg"
                    onClick={handleDownloadSvg}
                    className="rounded-lg border border-black/12 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1D1D1F] hover:bg-[#F2F2F7] transition-colors cursor-pointer"
                  >
                    Download SVG
                  </button>
                </div>
              </div>

              <div
                className="px-6 py-9 flex items-center justify-center transition-colors duration-200"
                style={{
                  backgroundColor: backdrop === 'dark' ? '#0D1117' : '#F6F8FA',
                }}
              >
                <div
                  className="svg-stage w-full max-w-[495px]"
                  dangerouslySetInnerHTML={{ __html: previewSvg }}
                />
              </div>
            </div>

            {/* Step 1: Workflow YAML */}
            <div className="studio-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-black/8 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-[#1D1D1F]">
                    1. Add GitHub Action Workflow
                  </h2>
                  <p className="text-xs text-[#6E6E73] mt-0.5">
                    Save as{' '}
                    <code className="font-mono text-[#1D1D1F]">
                      .github/workflows/appstore-stats.yml
                    </code>{' '}
                    in your profile repo, then run it once from the Actions tab.
                  </p>
                </div>
                <button
                  type="button"
                  id="copy-workflow"
                  onClick={() => copyToClipboard(workflowYaml, 'Workflow YAML')}
                  className="shrink-0 rounded-full bg-[#007AFF] hover:bg-[#0062CC] text-white px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Copy YAML
                </button>
              </div>
              <pre className="m-0 p-4 bg-[#161B22] text-[#E6EDF3] text-[12px] leading-relaxed overflow-x-auto font-mono">
                <code>{workflowYaml}</code>
              </pre>
            </div>

            {/* Step 2: README Embed */}
            <div className="studio-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-black/8 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-sm font-semibold text-[#1D1D1F]">2. Embed in README.md</h2>
                  <div className="inline-flex rounded-lg bg-[#F2F2F7] p-0.5 text-[11px] font-medium">
                    <button
                      type="button"
                      id="tab-picture"
                      onClick={() => setReadmeTab('picture')}
                      className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                        readmeTab === 'picture'
                          ? 'bg-white text-[#1D1D1F] shadow-2xs'
                          : 'text-[#6E6E73]'
                      }`}
                    >
                      Auto Dark/Light HTML
                    </button>
                    <button
                      type="button"
                      id="tab-markdown"
                      onClick={() => setReadmeTab('markdown')}
                      className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                        readmeTab === 'markdown'
                          ? 'bg-white text-[#1D1D1F] shadow-2xs'
                          : 'text-[#6E6E73]'
                      }`}
                    >
                      Markdown
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  id="copy-readme"
                  onClick={() =>
                    copyToClipboard(
                      readmeTab === 'picture' ? readmeHtml : readmeMd,
                      readmeTab === 'picture' ? 'Auto Dark/Light HTML' : 'Markdown snippet'
                    )
                  }
                  className="shrink-0 rounded-full bg-[#1D1D1F] hover:bg-[#3A3A3C] text-white px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Copy Snippet
                </button>
              </div>
              <pre className="m-0 p-4 bg-[#161B22] text-[#E6EDF3] text-[12px] leading-relaxed overflow-x-auto font-mono">
                <code>{readmeTab === 'picture' ? readmeHtml : readmeMd}</code>
              </pre>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-black/8 py-6 text-center text-xs text-[#6E6E73]">
        <div className="mx-auto max-w-6xl px-5 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>MIT Licensed · Zero-Server Open Source for Apple Ecosystem Developers</span>
          <span>
            App Store is a service mark of Apple Inc. Metadata via public iTunes Lookup API.
          </span>
        </div>
      </footer>

      {/* Copy Toast with GitHub Star CTA */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="toast-enter fixed bottom-6 left-1/2 z-50 flex items-center gap-3 rounded-full bg-[#1D1D1F] text-white pl-4 pr-2.5 py-2 text-xs font-medium shadow-xl"
        >
          <span>{toastMessage}</span>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-[#007AFF] hover:bg-[#0A84FF] px-3 py-1 text-[11px] font-semibold text-white no-underline transition-colors"
          >
            <span>Star on GitHub</span>
            <span aria-hidden="true">★</span>
          </a>
        </div>
      )}
    </div>
  )
}
