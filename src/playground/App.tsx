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
  'apple-light': 'Light',
  'apple-dark': 'Dark',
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

  // Keyed async lookup state so setState is never called synchronously inside useEffect
  const [lookupState, setLookupState] = useState<{
    key: string
    status: 'loaded' | 'error'
    summary: PortfolioSummary | null
    error: string
  } | null>(null)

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

  useEffect(() => {
    if (!lookupKey) return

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
      setToastMessage('Copy failed — please copy manually')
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
      {/* Global Nav — ultra-thin pure black (#000000, 44px) */}
      <nav className="apple-global-nav" aria-label="Global">
        <div className="mx-auto max-w-[980px] h-full px-5 flex items-center justify-between">
          <a href="#hero" className="text-white no-underline font-semibold">
            appstore-readme-stats
          </a>
          <div className="flex items-center gap-5">
            <a href="#configure" className="text-[#cccccc] hover:text-white no-underline">
              Configure
            </a>
            <a href="#install" className="text-[#cccccc] hover:text-white no-underline">
              Workflow
            </a>
            <a
              href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline text-[#cccccc] hover:text-white no-underline"
            >
              Themes
            </a>
            <a
              href={`${REPO_URL}/blob/main/README.ko.md`}
              target="_blank"
              rel="noreferrer"
              className="text-[#cccccc] hover:text-white no-underline"
            >
              한국어
            </a>
          </div>
        </div>
      </nav>

      {/* Frosted Sub-Nav (52px parchment 80% + backdrop blur) */}
      <header className="apple-sub-nav sticky top-0 z-20">
        <div className="mx-auto max-w-[980px] h-full px-5 flex items-center justify-between">
          <span className="font-display text-[21px] font-semibold leading-[1.19] tracking-[0.231px] text-[#1d1d1f]">
            Developer Card
          </span>
          <div className="flex items-center gap-5">
            <a
              href="#configure"
              className="hidden sm:inline text-[14px] font-normal tracking-[-0.224px] text-[#1d1d1f] no-underline"
            >
              Customize
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-primary-pill !py-[6px] !px-[14px] !text-[12px]"
            >
              Star on GitHub
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Tile 1: Pure White Full-Bleed Product Hero (#ffffff) */}
        <section id="hero" className="bg-white py-16 sm:py-20 px-5">
          <div className="mx-auto max-w-[980px] text-center">
            <h1 className="font-display text-[36px] sm:text-[56px] font-semibold leading-[1.07] tracking-[-0.28px] text-[#1d1d1f]">
              App Store Stats.
            </h1>
            <p className="mt-3 text-[20px] sm:text-[26px] font-normal leading-[1.18] tracking-[0.196px] text-[#1d1d1f] max-w-[680px] mx-auto">
              Your shipped iOS portfolio, rendered directly in your GitHub README.
            </p>
            <p className="mt-2 text-[14px] font-normal tracking-[-0.224px] text-[#7a7a7a]">
              Zero servers. Zero API keys. Runs in your own GitHub Actions.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a href="#configure" className="btn-primary-pill !text-[17px] !py-[11px] !px-[22px]">
                Configure card
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary-pill !text-[17px] !py-[11px] !px-[22px]"
              >
                View on GitHub
              </a>
            </div>

            {/* Product Artifact Stage */}
            <div className="mt-12 sm:mt-14 flex flex-col items-center">
              <div
                className="w-full max-w-[620px] rounded-[18px] px-6 py-10 flex items-center justify-center transition-colors duration-200"
                style={{
                  backgroundColor: backdrop === 'dark' ? '#0D1117' : '#f5f5f7',
                }}
              >
                <div
                  className="svg-stage w-full max-w-[495px]"
                  dangerouslySetInnerHTML={{ __html: previewSvg }}
                />
              </div>

              {/* Quiet preset & surface switches directly below the artifact */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {!hasValidLiveIds &&
                  SAMPLE_PRESETS.map(preset => {
                    const active = preset.id === activePresetId
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        id={`preset-${preset.id}`}
                        onClick={() => setActivePresetId(preset.id)}
                        className={`option-chip px-3.5 py-1.5 ${active ? 'option-chip-selected' : ''}`}
                      >
                        {preset.label}
                      </button>
                    )
                  })}
                <button
                  type="button"
                  id="download-svg"
                  onClick={handleDownloadSvg}
                  className="btn-pearl-capsule"
                >
                  Download SVG
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Tile 2: Parchment Full-Bleed Store Configurator Grid (#f5f5f7) */}
        <section id="configure" className="bg-[#f5f5f7] py-16 sm:py-20 px-5">
          <div className="mx-auto max-w-[980px]">
            <div className="text-center mb-12">
              <h2 className="font-display text-[32px] sm:text-[40px] font-semibold leading-[1.1] tracking-[-0.28px] text-[#1d1d1f]">
                Make it yours.
              </h2>
              <p className="mt-2.5 text-[17px] font-normal leading-[1.47] tracking-[-0.374px] text-[#7a7a7a]">
                Paste your App Store links to live-preview your card and customize every detail.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Utility Card 1: App Store Links */}
              <div className="store-utility-card flex flex-col justify-between gap-4">
                <div>
                  <label
                    htmlFor="appstore-urls"
                    className="block text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]"
                  >
                    App Store URLs or IDs
                  </label>
                  <p className="mt-1 text-[14px] font-normal tracking-[-0.224px] text-[#7a7a7a]">
                    Combine your developer page with individual personal, club, or company apps.
                  </p>
                  <textarea
                    id="appstore-urls"
                    rows={3}
                    value={urlInput}
                    onChange={e => setUrlInput(e.target.value)}
                    placeholder={
                      'https://apps.apple.com/us/app/claude-by-anthropic/id6473753684\nhttps://apps.apple.com/us/app/chatgpt/id6448311069\nhttps://apps.apple.com/us/app/x/id333903271'
                    }
                    className="apple-input mt-4 rounded-[11px] px-3.5 py-2.5 font-mono text-[13px] resize-y"
                  />
                </div>

                <div className="text-[12px] font-normal tracking-[-0.12px] text-[#7a7a7a] min-h-[20px]">
                  {lookupStatus === 'loading' && <span>Fetching live App Store metadata…</span>}
                  {lookupStatus === 'loaded' && liveSummary && (
                    <span className="text-[#0066cc] font-semibold">
                      Live preview loaded ({liveSummary.totalApps}{' '}
                      {liveSummary.totalApps === 1 ? 'app' : 'apps'})
                    </span>
                  )}
                  {lookupStatus === 'error' && (
                    <span className="text-[#1d1d1f]">{lookupError}</span>
                  )}
                  {parsedInput.unrecognized.length > 0 && (
                    <span className="block mt-1">
                      Ignored: {parsedInput.unrecognized.slice(0, 3).join(', ')}
                    </span>
                  )}
                </div>
              </div>

              {/* Utility Card 2: GitHub Repository & Storefronts */}
              <div className="store-utility-card space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="github-username"
                      className="block text-[14px] font-semibold tracking-[-0.224px] text-[#1d1d1f] mb-1.5"
                    >
                      GitHub Username
                    </label>
                    <input
                      id="github-username"
                      type="text"
                      value={githubUsername}
                      onChange={e => setGithubUsername(e.target.value)}
                      placeholder="your-username"
                      className="apple-input rounded-full px-4 py-2"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="target-branch"
                      className="block text-[14px] font-semibold tracking-[-0.224px] text-[#1d1d1f] mb-1.5"
                    >
                      Output Branch
                    </label>
                    <input
                      id="target-branch"
                      type="text"
                      value={targetBranch}
                      onChange={e => setTargetBranch(e.target.value)}
                      placeholder="appstore-stats"
                      className="apple-input rounded-full px-4 py-2 font-mono text-[13px]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-[14px] font-semibold tracking-[-0.224px] text-[#1d1d1f] mb-2">
                    Storefronts (up to 5)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_COUNTRIES.map(code => {
                      const selected = effectiveCountries.includes(code)
                      return (
                        <button
                          key={code}
                          type="button"
                          id={`country-${code}`}
                          onClick={() => toggleCountry(code)}
                          className={`option-chip px-3.5 py-1.5 uppercase ${selected ? 'option-chip-selected' : ''}`}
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
                    className="block text-[14px] font-semibold tracking-[-0.224px] text-[#1d1d1f] mb-1.5"
                  >
                    Custom Title <span className="font-normal text-[#7a7a7a]">(optional)</span>
                  </label>
                  <input
                    id="custom-title"
                    type="text"
                    maxLength={80}
                    value={customTitle}
                    onChange={e => setCustomTitle(e.target.value)}
                    placeholder="SeungJin"
                    className="apple-input rounded-full px-4 py-2"
                  />
                </div>
              </div>

              {/* Utility Card 3: Theme & Backdrop */}
              <div className="store-utility-card space-y-5">
                <div>
                  <span className="block text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f] mb-3">
                    Appearance
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {THEME_NAMES.map(name => {
                      const palette = THEMES[name]
                      const active = selectedTheme === name
                      return (
                        <button
                          key={name}
                          type="button"
                          id={`theme-${name}`}
                          onClick={() => handleSelectTheme(name)}
                          className={`option-chip px-3.5 py-2 inline-flex items-center gap-2 ${active ? 'option-chip-selected' : ''}`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/20 shrink-0"
                            style={{
                              background:
                                palette.bg === 'none'
                                  ? 'repeating-conic-gradient(#d2d2d7 0% 25%, #ffffff 0% 50%) 50% / 6px 6px'
                                  : palette.bg,
                            }}
                          />
                          <span>{THEME_LABELS[name]}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-[14px] font-semibold tracking-[-0.224px] text-[#1d1d1f] mb-2">
                    Preview Surface
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      id="backdrop-light"
                      onClick={() => setBackdrop('light')}
                      className={`option-chip px-4 py-1.5 ${backdrop === 'light' ? 'option-chip-selected' : ''}`}
                    >
                      Light README
                    </button>
                    <button
                      type="button"
                      id="backdrop-dark"
                      onClick={() => setBackdrop('dark')}
                      className={`option-chip px-4 py-1.5 ${backdrop === 'dark' ? 'option-chip-selected' : ''}`}
                    >
                      Dark README
                    </button>
                  </div>
                </div>
              </div>

              {/* Utility Card 4: Cold-Start & Metric Visibility */}
              <div className="store-utility-card space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="block text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-[#1d1d1f]">
                      Cold-Start Defense
                    </span>
                    <p className="mt-1 text-[14px] font-normal tracking-[-0.224px] text-[#7a7a7a]">
                      Simulate an early app with fewer than 5 reviews to preview engineering
                      metrics.
                    </p>
                  </div>
                  <button
                    type="button"
                    id="toggle-cold-start"
                    role="switch"
                    aria-checked={simulateColdStart}
                    onClick={() => setSimulateColdStart(v => !v)}
                    className={`option-chip shrink-0 px-4 py-1.5 ${simulateColdStart ? 'option-chip-selected' : ''}`}
                  >
                    {simulateColdStart ? 'On' : 'Off'}
                  </button>
                </div>

                <div>
                  <span className="block text-[14px] font-semibold tracking-[-0.224px] text-[#1d1d1f] mb-2">
                    Hide Fields
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {HIDE_OPTIONS.map(opt => {
                      const active = hideOptions.includes(opt)
                      return (
                        <button
                          key={opt}
                          type="button"
                          id={`hide-${opt}`}
                          onClick={() => toggleHideOption(opt)}
                          className={`option-chip px-3.5 py-1.5 ${active ? 'option-chip-selected' : ''}`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tile 3: Near-Black Full-Bleed Tile (#272729) — 2-Step Zero-Server Setup */}
        <section id="install" className="bg-[#272729] text-white py-16 sm:py-20 px-5">
          <div className="mx-auto max-w-[980px]">
            <div className="text-center mb-12">
              <h2 className="font-display text-[32px] sm:text-[40px] font-semibold leading-[1.1] tracking-[-0.28px] text-white">
                Two steps. Zero servers.
              </h2>
              <p className="mt-2.5 text-[17px] font-normal leading-[1.47] tracking-[-0.374px] text-[#cccccc]">
                GitHub Actions updates your SVG automatically every day on a dedicated branch.
              </p>
            </div>

            <div className="space-y-6">
              {/* Step 1 Code Frame */}
              <div className="rounded-[18px] bg-[#252527] border border-white/10 overflow-hidden">
                <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
                  <div>
                    <h3 className="text-[17px] font-semibold tracking-[-0.374px] text-white m-0">
                      1. .github/workflows/appstore-stats.yml
                    </h3>
                    <p className="mt-0.5 text-[14px] font-normal tracking-[-0.224px] text-[#cccccc] m-0">
                      Commit to your profile repo, then click Run workflow once in the Actions tab.
                    </p>
                  </div>
                  <button
                    type="button"
                    id="copy-workflow"
                    onClick={() => copyToClipboard(workflowYaml, 'Workflow YAML')}
                    className="btn-primary-pill"
                  >
                    Copy YAML
                  </button>
                </div>
                <pre className="m-0 p-6 text-[13px] leading-relaxed text-[#f5f5f7] overflow-x-auto font-mono">
                  <code>{workflowYaml}</code>
                </pre>
              </div>

              {/* Step 2 Code Frame */}
              <div className="rounded-[18px] bg-[#252527] border border-white/10 overflow-hidden">
                <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
                  <div className="flex flex-wrap items-center gap-4">
                    <h3 className="text-[17px] font-semibold tracking-[-0.374px] text-white m-0">
                      2. README.md
                    </h3>
                    <div className="flex items-center gap-2 text-[14px]">
                      <button
                        type="button"
                        id="tab-picture"
                        onClick={() => setReadmeTab('picture')}
                        className={`cursor-pointer bg-transparent border-0 p-0 ${
                          readmeTab === 'picture'
                            ? 'text-[#2997ff] font-semibold'
                            : 'text-[#cccccc] font-normal'
                        }`}
                      >
                        Auto Dark/Light HTML
                      </button>
                      <span className="text-white/25">·</span>
                      <button
                        type="button"
                        id="tab-markdown"
                        onClick={() => setReadmeTab('markdown')}
                        className={`cursor-pointer bg-transparent border-0 p-0 ${
                          readmeTab === 'markdown'
                            ? 'text-[#2997ff] font-semibold'
                            : 'text-[#cccccc] font-normal'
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
                    className="btn-primary-pill"
                  >
                    Copy Snippet
                  </button>
                </div>
                <pre className="m-0 p-6 text-[13px] leading-relaxed text-[#f5f5f7] overflow-x-auto font-mono">
                  <code>{readmeTab === 'picture' ? readmeHtml : readmeMd}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Parchment Footer (#f5f5f7) */}
      <footer className="bg-[#f5f5f7] py-12 px-5">
        <div className="mx-auto max-w-[980px] border-t border-[#e0e0e0] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px] font-normal leading-normal tracking-[-0.12px] text-[#7a7a7a]">
          <span>
            MIT License · Open source by{' '}
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[#0066cc] no-underline"
            >
              SeungJin051
            </a>
          </span>
          <span>
            App Store is a service mark of Apple Inc. Metadata via Apple public iTunes Lookup API.
          </span>
        </div>
      </footer>

      {/* Copy Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-full bg-[#1d1d1f] text-white pl-5 pr-2.5 py-2 text-[14px] font-normal tracking-[-0.224px]"
        >
          <span>{toastMessage}</span>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="btn-primary-pill !py-1 !px-3.5 !text-[12px]"
          >
            Star on GitHub
          </a>
        </div>
      )}
    </div>
  )
}
