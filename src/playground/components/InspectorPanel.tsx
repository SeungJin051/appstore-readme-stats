import { useRef, useState } from 'react'
import type { OssContributedRepo, OssContributionsSummary } from '@/services/github/contributions'
import type { GitHubStatsSummary } from '@/services/github/fetcher'
import {
  GITHUB_HIDE_OPTIONS,
  type GitHubHideOption,
  type OssSortOption,
} from '@/services/github/schema'
import { HIDE_OPTIONS, type HideOption } from '@/services/itunes/schema'
import {
  extractPairAppStoreId,
  extractPairPlayPackageId,
  parseAppPairs,
  type AppPair,
  type CardMode,
} from '@/services/unified/merger'
import {
  extractDisplayDomain,
  type WebProjectInputItem,
  type WebProjectLayout,
} from '@/services/web/schema'
import { formatCompactNumber } from '@/shared/xml'
import type { PlaygroundCopy, PlaygroundLang } from '../i18n'
import type { GitHubQuickLinks } from '../snippets'
import type { LiveWebPreviewMeta } from '../webIconPreview'
import { IosSwitch } from './IosSwitch'

export type ModuleTab = 'header' | 'github' | 'oss' | 'stack' | 'web' | 'media' | 'stores'

export interface ModuleItem {
  id: ModuleTab
  label: string
  tag: string
  enabled: boolean
  toggle: () => void
}

export const POPULAR_COUNTRIES = ['us', 'kr', 'jp', 'gb', 'de', 'ca'] as const
export const POPULAR_PLAY_LANGS = ['en', 'ko', 'ja', 'de', 'fr', 'es'] as const

export const STACK_PRESETS = {
  mobile: 'Mobile: Swift, SwiftUI, Kotlin, Flutter | Web: TypeScript, React | Cloud: Docker, AWS',
  web: 'Frontend: TypeScript, React, Next.js, Tailwind | Backend: Node.js, PostgreSQL | Infra: Docker, Vercel',
  backend:
    'Languages: Go, Python, Rust, Java | Frameworks: Spring, FastAPI | Infra: Kubernetes, AWS',
} as const

export const MEDIA_PRESETS = {
  single:
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=960&q=80 :: Workspace :: Late-night Swift & TypeScript sessions.',
  carousel: [
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=960&q=80 :: Desk Setup :: Minimal studio setup for iOS and web work.',
    'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=960&q=80 :: Mobile Craft :: Native interfaces tested on real iPhone hardware.',
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=960&q=80 :: Open Source :: Zero-server developer tools built in TypeScript.',
  ].join('\n'),
} as const

export const WEB_PRESETS = {
  dual: [
    'https://canvas.studio :: Canvas Studio :: Real-time design & prototyping workspace built with WebGPU and TypeScript. :: https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=960&q=80',
    'https://pulse.metrics.dev :: Pulse Analytics :: Privacy-first web analytics with sub-50ms edge queries and zero cookies. :: https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=960&q=80',
  ].join('\n'),
  wide: 'https://canvas.studio :: Canvas Studio — Spatial Design for the Web :: Build interactive prototypes, design tokens, and production React components in one zero-latency browser canvas. :: https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=960&q=80',
} as const

export interface InspectorPanelProps {
  t: PlaygroundCopy
  lang: PlaygroundLang
  activeTab: ModuleTab
  modules: ModuleItem[]
  onSelectTab: (tab: ModuleTab) => void

  // GitHub account & branch
  githubUsername: string
  hasInvalidUsername: boolean
  quickLinks: GitHubQuickLinks
  targetBranch: string
  hasInvalidBranch: boolean
  onChangeGithubUsername: (v: string) => void
  onChangeTargetBranch: (v: string) => void

  // Profile Header
  profileName: string
  profileRole: string
  profileBio: string
  profileStatus: string
  profileAvatar: boolean
  onChangeProfileName: (v: string) => void
  onChangeProfileRole: (v: string) => void
  onChangeProfileBio: (v: string) => void
  onChangeProfileStatus: (v: string) => void
  onToggleProfileAvatar: () => void

  // GitHub Stats
  githubLookupStatus: 'idle' | 'loading' | 'loaded' | 'error'
  liveGithubStats: GitHubStatsSummary | null
  githubTitle: string
  githubIncludePrivate: boolean
  githubHide: GitHubHideOption[]
  onChangeGithubTitle: (v: string) => void
  onToggleGithubIncludePrivate: () => void
  onToggleGithubHide: (opt: GitHubHideOption) => void

  // Open Source Contributions
  ossLookupStatus: 'idle' | 'loading' | 'loaded' | 'error'
  liveOssSummary: OssContributionsSummary | null
  ossCandidateRepos: OssContributedRepo[]
  ossTitle: string
  ossInclude: string
  ossExclude: string
  ossSort: OssSortOption
  onChangeOssTitle: (v: string) => void
  onChangeOssInclude: (v: string) => void
  onChangeOssExclude: (v: string) => void
  onChangeOssSort: (sort: OssSortOption) => void
  onToggleOssRepo: (nameWithOwner: string) => void
  onResetOssSelection: () => void

  // Tech Stack
  techStackInput: string
  stackTitle: string
  stackSubtitle: string
  onChangeTechStackInput: (v: string) => void
  onChangeStackTitle: (v: string) => void
  onChangeStackSubtitle: (v: string) => void

  // Web Projects (OG Cards)
  webItems: WebProjectInputItem[]
  webPreviewMeta: Record<string, LiveWebPreviewMeta>
  webLayout: WebProjectLayout
  webAddError: string | null
  onAddWebUrls: (raw: string) => boolean
  onUpdateWebItem: (index: number, patch: Partial<WebProjectInputItem>) => void
  onRemoveWebItem: (index: number) => void
  onApplyWebPreset: (preset: 'dual' | 'wide') => void
  onChangeWebLayout: (layout: WebProjectLayout) => void

  // Photo / Carousel
  mediaItemsInput: string
  mediaLayout: 'card' | 'wide'
  mediaInterval: number
  mediaSlideCount: number
  mediaInvalid: boolean
  localMediaEntries: Array<{ repoPath: string; dataUri: string; byteSize: number }>
  mediaUploading: boolean
  mediaUploadError: string | null
  canDownloadMediaSvg: boolean
  onChangeMediaItemsInput: (v: string) => void
  onChangeMediaLayout: (layout: 'card' | 'wide') => void
  onChangeMediaInterval: (sec: number) => void
  onUploadMediaFiles: (files: FileList | File[]) => void
  onRemoveLocalMedia: (repoPath: string) => void
  onDownloadMediaSvg: () => void

  // Store Apps (App Store & Google Play)
  urlInput: string
  lookupStatus: 'idle' | 'loading' | 'loaded' | 'error'
  liveLoadedCount: number | null
  lookupError: string
  playDetectedParts: string[]
  unrecognizedUrls: string[]
  showDualStoreOptions: boolean
  cardMode: CardMode
  pairAppsInput: string
  pairAppsError: string | null
  appStorePairOptions: Array<{ id: string; name: string }>
  playStorePairOptions: Array<{ id: string; name: string }>
  showAppStoreSection: boolean
  displayedCountries: string[]
  effectiveCountries: string[]
  customCountryInput: string
  showPlayStoreSection: boolean
  effectivePlayCountry: string
  effectivePlayLang: string
  showSeparateCards: boolean
  showDownloads: boolean
  customTitle: string
  excludeInput: string
  hideOptions: HideOption[]
  onChangeUrlInput: (v: string) => void
  onChangeCardMode: (mode: CardMode) => void
  onChangePairAppsInput: (v: string) => void
  onToggleCountry: (code: string) => void
  onChangeCustomCountryInput: (v: string) => void
  onAddCustomCountry: () => void
  onChangePlayCountry: (code: string) => void
  onChangePlayLang: (lang: string) => void
  onToggleShowDownloads: () => void
  onChangeCustomTitle: (v: string) => void
  onChangeExcludeInput: (v: string) => void
  onToggleHideOption: (opt: HideOption) => void
}

export function InspectorPanel(props: InspectorPanelProps) {
  const { t, lang, activeTab, modules, onSelectTab } = props
  const isActiveModuleEnabled = modules.find(m => m.id === activeTab)?.enabled ?? false
  const [isDraggingMedia, setIsDraggingMedia] = useState(false)
  const [webUrlDraft, setWebUrlDraft] = useState('')
  const [pairAppleDraft, setPairAppleDraft] = useState('')
  const [pairPlayDraft, setPairPlayDraft] = useState('')
  const [pairDraftError, setPairDraftError] = useState<string | null>(null)
  const mediaFileInputRef = useRef<HTMLInputElement | null>(null)

  const currentAppPairs: AppPair[] = (() => {
    try {
      return parseAppPairs(props.pairAppsInput)
    } catch {
      return []
    }
  })()

  function submitWebUrlDraft() {
    if (!webUrlDraft.trim()) return
    const ok = props.onAddWebUrls(webUrlDraft)
    if (ok) setWebUrlDraft('')
  }

  function submitAppPairDraft() {
    const rawA = pairAppleDraft.trim()
    const rawB = pairPlayDraft.trim()
    let resolved: AppPair | null = null

    if (rawA && !rawB) {
      try {
        const parsed = parseAppPairs(rawA)
        if (parsed.length > 0) resolved = parsed[0]!
      } catch {
        // fall through to validation error
      }
    } else if (rawA && rawB) {
      const aApple = extractPairAppStoreId(rawA)
      const bPlay = extractPairPlayPackageId(rawB)
      if (aApple && bPlay) {
        resolved = { appStoreId: aApple, playAppId: bPlay }
      } else {
        const aPlay = extractPairPlayPackageId(rawA)
        const bApple = extractPairAppStoreId(rawB)
        if (aPlay && bApple) {
          resolved = { appStoreId: bApple, playAppId: aPlay }
        }
      }
    }

    if (!resolved) {
      setPairDraftError(
        lang === 'ko'
          ? 'App Store 앱 링크(https://apps.apple.com/.../id...)와 Google Play 앱 링크(https://play.google.com/store/apps/details?id=...)를 각각 입력해 주세요.'
          : 'Paste one App Store app URL (https://apps.apple.com/.../id...) and one Google Play app URL (https://play.google.com/store/apps/details?id=...).'
      )
      return
    }

    const merged = [
      ...currentAppPairs.filter(
        p => p.appStoreId !== resolved!.appStoreId && p.playAppId !== resolved!.playAppId
      ),
      resolved,
    ]
    props.onChangePairAppsInput(merged.map(p => `${p.appStoreId}=${p.playAppId}`).join(', '))
    setPairAppleDraft('')
    setPairPlayDraft('')
    setPairDraftError(null)
  }

  function removeAppPair(appStoreId: string, playAppId: string) {
    const next = currentAppPairs.filter(
      p => !(p.appStoreId === appStoreId && p.playAppId === playAppId)
    )
    props.onChangePairAppsInput(next.map(p => `${p.appStoreId}=${p.playAppId}`).join(', '))
  }

  return (
    <div className="flex flex-col gap-4">
      {/* 1. GitHub Handle + Branch Card */}
      <div className="studio-panel p-5 flex flex-col gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="github-username" className="text-[12.5px] font-semibold text-[#1d1d1f]">
              {t.usernameLabel}
            </label>
            {props.quickLinks.isReady && (
              <a
                href={props.quickLinks.profileRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[11.5px] text-[#0066cc] no-underline hover:underline truncate max-w-[200px]"
              >
                {props.quickLinks.username}/{props.quickLinks.username} ↗
              </a>
            )}
          </div>
          <input
            id="github-username"
            type="text"
            value={props.githubUsername}
            onChange={e => props.onChangeGithubUsername(e.target.value)}
            placeholder={t.usernamePlaceholder}
            aria-invalid={props.hasInvalidUsername}
            className="apple-input h-[38px] px-3"
          />
          {props.hasInvalidUsername ? (
            <p className="mt-1 text-[11.5px] text-[#b42318]">{t.invalidUsernameWarning}</p>
          ) : (
            <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.usernameHint}</p>
          )}
        </div>

        <details className="border-t border-black/[0.07] pt-2.5 group">
          <summary className="cursor-pointer select-none list-none flex items-center justify-between text-[12px] text-[#6e6e73] hover:text-[#1d1d1f]">
            <span>
              {t.advancedBranchToggle}:{' '}
              <code className="font-mono text-[#1d1d1f]">
                {props.targetBranch.trim() || 'appstore-stats'}
              </code>
            </span>
            <span
              aria-hidden="true"
              className="text-[11px] transition-transform group-open:rotate-180"
            >
              ▾
            </span>
          </summary>
          <div className="mt-2.5">
            <input
              id="target-branch"
              type="text"
              value={props.targetBranch}
              onChange={e => props.onChangeTargetBranch(e.target.value)}
              placeholder="appstore-stats"
              aria-invalid={props.hasInvalidBranch}
              className="apple-input h-[36px] px-3 font-mono text-[12.5px]"
            />
            <p
              className={`mt-1 text-[11.5px] ${props.hasInvalidBranch ? 'text-[#b42318]' : 'text-[#6e6e73]'}`}
            >
              {props.hasInvalidBranch ? t.invalidBranchWarning : t.branchHint}
            </p>
          </div>
        </details>
      </div>

      {/* 2. Modules Selector Grid (6 Clean Tiles with iOS Switches) */}
      <div className="studio-panel p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[13.5px] font-semibold text-[#1d1d1f]">{t.kitModulesTitle}</h2>
          <span className="text-[11.5px] text-[#6e6e73]">
            {modules.filter(m => m.enabled).length} / {modules.length}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {modules.map(mod => {
            const isFocused = activeTab === mod.id
            return (
              <div
                key={mod.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectTab(mod.id)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectTab(mod.id)
                  }
                }}
                className={`flex items-center justify-between gap-2 rounded-[12px] border px-3 py-2.5 cursor-pointer transition-all select-none ${
                  isFocused
                    ? 'border-[#0071e3] bg-[#0071e3]/[0.06]'
                    : mod.enabled
                      ? 'border-black/[0.11] bg-white hover:border-black/[0.22]'
                      : 'border-black/[0.07] bg-[#fafafc] opacity-75 hover:opacity-100'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-[#1d1d1f] truncate">
                    {mod.label}
                  </div>
                  <div className="text-[10.5px] text-[#6e6e73] font-mono">{mod.tag}</div>
                </div>
                <IosSwitch
                  id={`toggle-module-${mod.id}`}
                  checked={mod.enabled}
                  label={mod.label}
                  onToggle={mod.toggle}
                />
              </div>
            )
          })}
        </div>
      </div>

      {/* 3. Focused Active Module Editor */}
      <div className="studio-panel p-5 flex flex-col gap-4">
        {!isActiveModuleEnabled && (
          <div className="flex items-center justify-between gap-3 rounded-[12px] bg-[#f5f5f7] px-3.5 py-2.5 text-[12px] text-[#6e6e73]">
            <span>
              {lang === 'ko'
                ? '이 모듈이 꺼져 있습니다. 켜면 미리보기에 바로 반영됩니다.'
                : 'This module is turned off. Enable it to include in your Bento kit.'}
            </span>
            <button
              type="button"
              onClick={() => modules.find(m => m.id === activeTab)?.toggle()}
              className="btn-primary-pill !px-3 !py-1 !text-[11.5px]"
            >
              {lang === 'ko' ? '켜기' : 'Enable'}
            </button>
          </div>
        )}

        {activeTab === 'header' && (
          <>
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">{t.profileCardTitle}</h3>
              <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.profileCardDesc}</p>
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                >
                  {t.profileNameLabel}
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={props.profileName}
                  onChange={e => props.onChangeProfileName(e.target.value)}
                  placeholder={t.profileNamePlaceholder}
                  className="apple-input h-[38px] px-3"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-role"
                  className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                >
                  {t.profileRoleLabel}
                </label>
                <input
                  id="profile-role"
                  type="text"
                  value={props.profileRole}
                  onChange={e => props.onChangeProfileRole(e.target.value)}
                  placeholder={t.profileRolePlaceholder}
                  className="apple-input h-[38px] px-3"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-bio"
                  className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                >
                  {t.profileBioLabel}
                </label>
                <input
                  id="profile-bio"
                  type="text"
                  value={props.profileBio}
                  onChange={e => props.onChangeProfileBio(e.target.value)}
                  placeholder={t.profileBioPlaceholder}
                  className="apple-input h-[38px] px-3"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-status"
                  className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                >
                  {t.profileStatusLabel}{' '}
                  <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                </label>
                <input
                  id="profile-status"
                  type="text"
                  value={props.profileStatus}
                  onChange={e => props.onChangeProfileStatus(e.target.value)}
                  placeholder={t.profileStatusPlaceholder}
                  className="apple-input h-[38px] px-3"
                />
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/[0.07]">
                <div>
                  <div className="text-[12.5px] font-semibold text-[#1d1d1f]">
                    {t.profileAvatarLabel}
                  </div>
                  <div className="text-[11.5px] text-[#6e6e73]">{t.profileAvatarDesc}</div>
                </div>
                <IosSwitch
                  id="profile-avatar-toggle"
                  checked={props.profileAvatar}
                  label={t.profileAvatarLabel}
                  onToggle={props.onToggleProfileAvatar}
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'github' && (
          <>
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">{t.githubCardTitle}</h3>
              <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.githubCardDesc}</p>
            </div>
            <div className="rounded-[10px] bg-[#f5f5f7] px-3 py-2 text-[12px] text-[#6e6e73]">
              {props.githubLookupStatus === 'loading'
                ? t.githubLiveLoading
                : props.githubLookupStatus === 'loaded' && props.liveGithubStats
                  ? t.githubLiveLoaded(props.liveGithubStats.username)
                  : t.githubLiveFallback}
            </div>
            <div>
              <label
                htmlFor="github-card-title"
                className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
              >
                {t.githubTitleLabel}{' '}
                <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
              </label>
              <input
                id="github-card-title"
                type="text"
                value={props.githubTitle}
                onChange={e => props.onChangeGithubTitle(e.target.value)}
                placeholder={t.githubTitlePlaceholder}
                className="apple-input h-[38px] px-3"
              />
            </div>
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/[0.07]">
              <div>
                <div className="text-[12.5px] font-semibold text-[#1d1d1f]">
                  {t.githubPrivateLabel}
                </div>
                <div className="text-[11.5px] text-[#6e6e73]">{t.githubPrivateDesc}</div>
              </div>
              <IosSwitch
                id="github-include-private"
                checked={props.githubIncludePrivate}
                label={t.githubPrivateLabel}
                onToggle={props.onToggleGithubIncludePrivate}
              />
            </div>
            <div className="pt-2 border-t border-black/[0.07]">
              <span className="block text-[12px] font-semibold text-[#1d1d1f] mb-2">
                {t.githubHideLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {GITHUB_HIDE_OPTIONS.map(opt => {
                  const active = props.githubHide.includes(opt)
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => props.onToggleGithubHide(opt)}
                      className={`option-chip px-3 py-1 ${active ? 'option-chip-selected' : ''}`}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'oss' && (
          <>
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">{t.ossCardTitle}</h3>
              <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.ossCardDesc}</p>
            </div>
            <div className="rounded-[10px] bg-[#f5f5f7] px-3 py-2 text-[12px] text-[#6e6e73]">
              {props.ossLookupStatus === 'loading'
                ? t.ossLiveLoading
                : props.ossLookupStatus === 'loaded' && props.liveOssSummary
                  ? t.ossLiveLoaded(
                      props.liveOssSummary.totalRepos,
                      props.liveOssSummary.totalMergedPRs
                    )
                  : t.ossLiveFallback}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[12px] font-semibold text-[#1d1d1f]">{t.ossSortLabel}</span>
              <div className="apple-segmented">
                <button
                  type="button"
                  id="oss-sort-stars"
                  aria-pressed={props.ossSort === 'stars'}
                  onClick={() => props.onChangeOssSort('stars')}
                  className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${props.ossSort === 'stars' ? 'apple-segmented-btn-active' : ''}`}
                >
                  {t.ossSortStars}
                </button>
                <button
                  type="button"
                  id="oss-sort-prs"
                  aria-pressed={props.ossSort === 'prs'}
                  onClick={() => props.onChangeOssSort('prs')}
                  className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${props.ossSort === 'prs' ? 'apple-segmented-btn-active' : ''}`}
                >
                  {t.ossSortPrs}
                </button>
              </div>
            </div>
            {props.ossCandidateRepos.length > 0 &&
              (() => {
                const includeSet = new Set(
                  props.ossInclude
                    .split(/[\s,]+/)
                    .map(s => s.trim().toLowerCase())
                    .filter(Boolean)
                )
                const excludeSet = new Set(
                  props.ossExclude
                    .split(/[\s,]+/)
                    .map(s => s.trim().toLowerCase())
                    .filter(Boolean)
                )
                const isFiltered = includeSet.size > 0 || excludeSet.size > 0
                return (
                  <div className="pt-1">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[12px] font-semibold text-[#1d1d1f]">
                        {t.ossPickerLabel}
                      </span>
                      {isFiltered && (
                        <button
                          type="button"
                          onClick={props.onResetOssSelection}
                          className="text-[11.5px] font-medium text-[#0071e3] hover:underline"
                        >
                          {t.ossPickerReset}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {props.ossCandidateRepos.map(repo => {
                        const slugLower = repo.nameWithOwner.toLowerCase()
                        const ownerLower = repo.owner.toLowerCase()
                        const included =
                          includeSet.size === 0 ||
                          includeSet.has(slugLower) ||
                          includeSet.has(ownerLower)
                        const excluded = excludeSet.has(slugLower) || excludeSet.has(ownerLower)
                        const active = included && !excluded
                        return (
                          <button
                            key={repo.nameWithOwner}
                            type="button"
                            aria-pressed={active}
                            onClick={() => props.onToggleOssRepo(repo.nameWithOwner)}
                            className={`option-chip inline-flex items-center gap-1.5 px-2.5 py-1 !text-[11.5px] max-w-full ${active ? 'option-chip-selected' : 'opacity-65'}`}
                            title={repo.nameWithOwner}
                          >
                            <span className="shrink-0">{active ? '✓' : '+'}</span>
                            <span className="truncate max-w-[180px] font-mono">
                              {repo.nameWithOwner}
                            </span>
                            {repo.stars > 0 && (
                              <span className="shrink-0 opacity-75">
                                ★{formatCompactNumber(repo.stars)}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })()}
            <div>
              <label
                htmlFor="oss-card-title"
                className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
              >
                {t.ossTitleLabel}{' '}
                <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
              </label>
              <input
                id="oss-card-title"
                type="text"
                maxLength={80}
                value={props.ossTitle}
                onChange={e => props.onChangeOssTitle(e.target.value)}
                placeholder={t.ossTitlePlaceholder}
                className="apple-input h-[38px] px-3"
              />
            </div>
            <div>
              <label
                htmlFor="oss-include"
                className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
              >
                {t.ossIncludeLabel}{' '}
                <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
              </label>
              <input
                id="oss-include"
                type="text"
                value={props.ossInclude}
                onChange={e => props.onChangeOssInclude(e.target.value)}
                placeholder={t.ossIncludePlaceholder}
                className="apple-input h-[36px] px-3 font-mono text-[12px]"
              />
            </div>
            <div>
              <label
                htmlFor="oss-exclude"
                className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
              >
                {t.ossExcludeLabel}{' '}
                <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
              </label>
              <input
                id="oss-exclude"
                type="text"
                value={props.ossExclude}
                onChange={e => props.onChangeOssExclude(e.target.value)}
                placeholder={t.ossExcludePlaceholder}
                className="apple-input h-[36px] px-3 font-mono text-[12px]"
              />
            </div>
          </>
        )}

        {activeTab === 'stack' && (
          <>
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">{t.stackCardTitle}</h3>
              <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.stackCardDesc}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => props.onChangeTechStackInput(STACK_PRESETS.mobile)}
                className="option-chip px-2.5 py-1 !text-[11.5px]"
              >
                {t.stackPresetMobile}
              </button>
              <button
                type="button"
                onClick={() => props.onChangeTechStackInput(STACK_PRESETS.web)}
                className="option-chip px-2.5 py-1 !text-[11.5px]"
              >
                {t.stackPresetWeb}
              </button>
              <button
                type="button"
                onClick={() => props.onChangeTechStackInput(STACK_PRESETS.backend)}
                className="option-chip px-2.5 py-1 !text-[11.5px]"
              >
                {t.stackPresetBackend}
              </button>
            </div>
            <div>
              <label
                htmlFor="tech-stack-input"
                className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
              >
                {t.stackInputLabel}
              </label>
              <textarea
                id="tech-stack-input"
                rows={3}
                value={props.techStackInput}
                onChange={e => props.onChangeTechStackInput(e.target.value)}
                placeholder={STACK_PRESETS.mobile}
                className="apple-input px-3 py-2 font-mono text-[12px] resize-y"
              />
              <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.stackInputHint}</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="stack-title"
                  className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                >
                  {t.stackTitleLabel}
                </label>
                <input
                  id="stack-title"
                  type="text"
                  value={props.stackTitle}
                  onChange={e => props.onChangeStackTitle(e.target.value)}
                  placeholder={t.stackTitlePlaceholder}
                  className="apple-input h-[36px] px-3"
                />
              </div>
              <div>
                <label
                  htmlFor="stack-subtitle"
                  className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                >
                  {t.stackSubtitleLabel}
                </label>
                <input
                  id="stack-subtitle"
                  type="text"
                  value={props.stackSubtitle}
                  onChange={e => props.onChangeStackSubtitle(e.target.value)}
                  placeholder={t.stackSubtitlePlaceholder}
                  className="apple-input h-[36px] px-3"
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'web' && (
          <>
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">{t.webCardTitle}</h3>
              <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.webCardDesc}</p>
            </div>

            {/* URL-First Quick Add Bar (zero :: syntax!) */}
            <div>
              <label
                htmlFor="web-url-input"
                className="block text-[12px] font-semibold text-[#1d1d1f] mb-1.5"
              >
                {t.webInputLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="web-url-input"
                  type="text"
                  value={webUrlDraft}
                  onChange={e => setWebUrlDraft(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      submitWebUrlDraft()
                    }
                  }}
                  placeholder={t.webUrlPlaceholder}
                  disabled={props.webItems.length >= 4}
                  className="apple-input h-[38px] px-3 font-mono text-[12.5px] flex-1"
                />
                <button
                  type="button"
                  id="web-url-add-btn"
                  disabled={props.webItems.length >= 4 || !webUrlDraft.trim()}
                  onClick={submitWebUrlDraft}
                  className="btn-primary-pill !h-[38px] !px-4 !text-[12.5px] shrink-0"
                >
                  + {t.webAddBtn}
                </button>
              </div>
              {props.webAddError ? (
                <p className="mt-1.5 text-[11.5px] text-[#b42318]">{props.webAddError}</p>
              ) : (
                <p className="mt-1.5 text-[11.5px] text-[#6e6e73]">
                  {props.webItems.length >= 4 ? t.webMaxHint : t.webInputHint}
                </p>
              )}
            </div>

            {/* Added Web Project Cards List */}
            {props.webItems.length > 0 && (
              <div className="flex flex-col gap-2">
                {props.webItems.map((item, idx) => {
                  const domain = extractDisplayDomain(item.url)
                  const liveMeta = props.webPreviewMeta[item.url]
                  const displayTitle = item.title?.trim() || liveMeta?.title || domain
                  const previewThumb = item.image || liveMeta?.ogImageUrl || liveMeta?.faviconUrl
                  const isSampleHost = domain === 'canvas.studio' || domain === 'pulse.metrics.dev'

                  return (
                    <div
                      key={`${item.url}-${idx}`}
                      className="rounded-[12px] border border-black/[0.09] bg-[#fafafc] p-3 flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {previewThumb ? (
                            <img
                              src={previewThumb}
                              alt={domain}
                              className="w-8 h-8 rounded-[8px] object-cover border border-black/[0.08] shrink-0 bg-white"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-[8px] border border-black/[0.08] bg-white flex items-center justify-center text-[12px] font-semibold text-[#0066cc] shrink-0">
                              {domain.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-semibold text-[#1d1d1f] truncate">
                              {displayTitle}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#6e6e73]">
                              <span className="font-mono truncate max-w-[165px]">{domain}</span>
                              {!isSampleHost && liveMeta?.status === 'loading' && (
                                <span className="text-[#0066cc] font-medium">
                                  · {t.webLoadingBadge}
                                </span>
                              )}
                              {!isSampleHost && liveMeta?.status === 'loaded' && (
                                <span className="text-[#0066cc] font-medium">
                                  · {t.webLoadedBadge}
                                </span>
                              )}
                              {!isSampleHost && liveMeta?.status === 'fallback' && !item.image && (
                                <span>· {t.webFallbackBadge}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${domain}`}
                          onClick={() => props.onRemoveWebItem(idx)}
                          className="text-[#6e6e73] hover:text-[#1d1d1f] text-[15px] leading-none px-1 py-0.5 cursor-pointer bg-transparent border-0 shrink-0"
                        >
                          ×
                        </button>
                      </div>

                      <details className="border-t border-black/[0.06] pt-2 group">
                        <summary className="cursor-pointer select-none list-none flex items-center justify-between text-[11.5px] text-[#6e6e73] hover:text-[#1d1d1f]">
                          <span>{t.webCustomizeToggle}</span>
                          <span
                            aria-hidden="true"
                            className="text-[10px] transition-transform group-open:rotate-180"
                          >
                            ▾
                          </span>
                        </summary>
                        <div className="mt-2 flex flex-col gap-2">
                          <input
                            type="text"
                            value={item.title ?? ''}
                            onChange={e =>
                              props.onUpdateWebItem(idx, { title: e.target.value || undefined })
                            }
                            placeholder={liveMeta?.title || t.webOverrideTitle}
                            className="apple-input h-[32px] px-2.5 text-[12px] bg-white"
                          />
                          <input
                            type="text"
                            value={item.description ?? ''}
                            onChange={e =>
                              props.onUpdateWebItem(idx, {
                                description: e.target.value || undefined,
                              })
                            }
                            placeholder={liveMeta?.description || t.webOverrideDesc}
                            className="apple-input h-[32px] px-2.5 text-[12px] bg-white"
                          />
                          <input
                            type="text"
                            value={item.image ?? ''}
                            onChange={e =>
                              props.onUpdateWebItem(idx, { image: e.target.value || undefined })
                            }
                            placeholder={liveMeta?.ogImageUrl || t.webOverrideImage}
                            className="apple-input h-[32px] px-2.5 font-mono text-[11.5px] bg-white"
                          />
                        </div>
                      </details>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => props.onApplyWebPreset('dual')}
                className="option-chip px-2.5 py-1 !text-[11.5px]"
              >
                {t.webPresetDual}
              </button>
              <button
                type="button"
                onClick={() => props.onApplyWebPreset('wide')}
                className="option-chip px-2.5 py-1 !text-[11.5px]"
              >
                {t.webPresetWide}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.07]">
              <span className="text-[12px] font-semibold text-[#1d1d1f]">{t.webLayoutLabel}</span>
              <div className="apple-segmented">
                <button
                  type="button"
                  id="web-layout-card"
                  aria-pressed={props.webLayout === 'card'}
                  onClick={() => props.onChangeWebLayout('card')}
                  className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${props.webLayout === 'card' ? 'apple-segmented-btn-active' : ''}`}
                >
                  {t.webLayoutCard}
                </button>
                <button
                  type="button"
                  id="web-layout-wide"
                  aria-pressed={props.webLayout === 'wide'}
                  onClick={() => props.onChangeWebLayout('wide')}
                  className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${props.webLayout === 'wide' ? 'apple-segmented-btn-active' : ''}`}
                >
                  {t.webLayoutWide}
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'media' && (
          <>
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">{t.mediaCardTitle}</h3>
              <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.mediaCardDesc}</p>
            </div>

            {/* Drag-and-Drop Local Photo Upload Zone (100% Zero-Server) */}
            <div
              role="button"
              tabIndex={0}
              id="media-dropzone"
              onClick={() => mediaFileInputRef.current?.click()}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  mediaFileInputRef.current?.click()
                }
              }}
              onDragOver={e => {
                e.preventDefault()
                setIsDraggingMedia(true)
              }}
              onDragLeave={() => setIsDraggingMedia(false)}
              onDrop={e => {
                e.preventDefault()
                setIsDraggingMedia(false)
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  props.onUploadMediaFiles(e.dataTransfer.files)
                }
              }}
              className={`rounded-[14px] border border-dashed px-4 py-4 text-center cursor-pointer transition-colors ${
                isDraggingMedia
                  ? 'border-[#0071e3] bg-[#0071e3]/[0.06]'
                  : 'border-black/[0.18] bg-[#fafafc] hover:border-[#0071e3]/60 hover:bg-[#0071e3]/[0.03]'
              }`}
            >
              <input
                ref={mediaFileInputRef}
                id="media-file-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={e => {
                  if (e.target.files && e.target.files.length > 0) {
                    props.onUploadMediaFiles(e.target.files)
                    e.target.value = ''
                  }
                }}
              />
              <div className="text-[13px] font-semibold text-[#1d1d1f]">
                {props.mediaUploading ? t.mediaProcessing : t.mediaDropTitle}
              </div>
              <p className="mt-1 text-[11.5px] text-[#6e6e73] leading-snug">
                {t.mediaDropSubtitle}
              </p>
            </div>

            {props.mediaUploadError && (
              <p className="text-[11.5px] text-[#b42318]">{props.mediaUploadError}</p>
            )}

            {props.localMediaEntries.length > 0 && (
              <div className="rounded-[12px] border border-black/[0.08] bg-[#fafafc] p-3 flex flex-col gap-2.5">
                <div className="flex flex-wrap gap-2">
                  {props.localMediaEntries.map(item => (
                    <div
                      key={item.repoPath}
                      className="inline-flex items-center gap-2 rounded-[10px] border border-black/[0.1] bg-white pl-1.5 pr-2 py-1"
                    >
                      <img
                        src={item.dataUri}
                        alt={item.repoPath}
                        className="w-7 h-7 rounded-[6px] object-cover shrink-0"
                      />
                      <div className="min-w-0 leading-tight">
                        <div className="font-mono text-[11px] text-[#1d1d1f] truncate max-w-[130px]">
                          {item.repoPath}
                        </div>
                        <div className="text-[10px] text-[#6e6e73]">
                          {Math.max(1, Math.round(item.byteSize / 1024))} KB
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.repoPath}`}
                        onClick={() => props.onRemoveLocalMedia(item.repoPath)}
                        className="ml-0.5 text-[#6e6e73] hover:text-[#1d1d1f] text-[13px] leading-none px-1 cursor-pointer bg-transparent border-0"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {props.canDownloadMediaSvg && (
                    <button
                      type="button"
                      id="download-media-svg"
                      onClick={props.onDownloadMediaSvg}
                      className="btn-primary-pill !text-[12px] !px-3.5 !py-1.5"
                    >
                      {t.mediaDownloadSvg} ↓
                    </button>
                  )}
                  {props.quickLinks.isReady && (
                    <a
                      href={props.quickLinks.uploadAssetsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary-pill !text-[12px] !px-3 !py-1.5"
                    >
                      {t.mediaUploadRepoLink}
                    </a>
                  )}
                </div>
                <p className="text-[11px] text-[#6e6e73] leading-relaxed">{t.mediaDownloadHint}</p>
              </div>
            )}

            <div>
              <label
                htmlFor="media-items-input"
                className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
              >
                {t.mediaInputLabel}
              </label>
              <textarea
                id="media-items-input"
                rows={3}
                value={props.mediaItemsInput}
                onChange={e => props.onChangeMediaItemsInput(e.target.value)}
                placeholder={
                  '![Desk](https://github.com/user-attachments/assets/...) :: Title :: Caption'
                }
                className="apple-input px-3 py-2 font-mono text-[12px] resize-y"
              />
              <p className="mt-1 text-[11.5px] text-[#6e6e73]">{t.mediaInputHint}</p>
              {props.mediaInvalid && (
                <p className="mt-1 text-[11.5px] text-[#b42318]">{t.mediaInvalidWarning}</p>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.07]">
              <span className="text-[12px] font-semibold text-[#1d1d1f]">{t.mediaLayoutLabel}</span>
              <div className="apple-segmented">
                <button
                  type="button"
                  id="media-layout-card"
                  aria-pressed={props.mediaLayout === 'card'}
                  onClick={() => props.onChangeMediaLayout('card')}
                  className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${props.mediaLayout === 'card' ? 'apple-segmented-btn-active' : ''}`}
                >
                  {t.mediaLayoutCard}
                </button>
                <button
                  type="button"
                  id="media-layout-wide"
                  aria-pressed={props.mediaLayout === 'wide'}
                  onClick={() => props.onChangeMediaLayout('wide')}
                  className={`apple-segmented-btn !text-[11.5px] !px-2.5 !py-1 ${props.mediaLayout === 'wide' ? 'apple-segmented-btn-active' : ''}`}
                >
                  {t.mediaLayoutWide}
                </button>
              </div>
            </div>
            {props.mediaSlideCount > 1 && (
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="media-interval"
                  className="text-[12px] font-semibold text-[#1d1d1f]"
                >
                  {t.mediaIntervalLabel}
                </label>
                <input
                  id="media-interval"
                  type="number"
                  min={2}
                  max={15}
                  value={props.mediaInterval}
                  onChange={e => {
                    const val = Number(e.target.value)
                    if (Number.isFinite(val)) {
                      props.onChangeMediaInterval(Math.max(2, Math.min(15, Math.round(val))))
                    }
                  }}
                  className="apple-input !w-[68px] h-[34px] px-2 text-center font-mono text-[12.5px]"
                />
              </div>
            )}
          </>
        )}

        {activeTab === 'stores' && (
          <>
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#1d1d1f]">{t.urlsLabel}</h3>
              <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">{t.urlsDesc}</p>
            </div>
            <div>
              <textarea
                id="appstore-urls"
                rows={3}
                value={props.urlInput}
                onChange={e => props.onChangeUrlInput(e.target.value)}
                placeholder={
                  'https://apps.apple.com/us/app/claude-by-anthropic/id6473753684\nhttps://play.google.com/store/apps/details?id=com.anthropic.claude'
                }
                className="apple-input px-3 py-2 font-mono text-[12px] resize-y"
              />
              <div className="mt-1.5 text-[11.5px] space-y-0.5">
                {props.lookupStatus === 'loading' && (
                  <span className="block text-[#6e6e73]">{t.fetchingLive}</span>
                )}
                {props.lookupStatus === 'loaded' && props.liveLoadedCount !== null && (
                  <span className="block text-[#0066cc] font-semibold">
                    {t.liveLoaded(props.liveLoadedCount)}
                  </span>
                )}
                {props.lookupStatus === 'error' && (
                  <span className="block text-[#b42318]">{props.lookupError}</span>
                )}
                {props.playDetectedParts.length > 0 && (
                  <span className="block text-[#0066cc] font-semibold">
                    {t.playDetected(props.playDetectedParts)}
                  </span>
                )}
                {props.unrecognizedUrls.length > 0 && (
                  <span className="block text-[#6e6e73]">
                    {t.ignoredLabel} {props.unrecognizedUrls.slice(0, 3).join(', ')}
                  </span>
                )}
              </div>
            </div>

            {props.showDualStoreOptions && (
              <div className="pt-2.5 border-t border-black/[0.07] space-y-2.5">
                <span className="block text-[12px] font-semibold text-[#1d1d1f]">
                  {t.cardModeLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(['unified', 'separate'] as const).map(mode => {
                    const selected = props.cardMode === mode
                    const label = mode === 'unified' ? t.cardModeUnified : t.cardModeSeparate
                    return (
                      <button
                        key={mode}
                        type="button"
                        id={`card-mode-${mode}`}
                        aria-pressed={selected}
                        onClick={() => props.onChangeCardMode(mode)}
                        className={`option-chip px-3 py-1 ${selected ? 'option-chip-selected' : ''}`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
                {props.cardMode !== 'separate' && (
                  <div className="space-y-2">
                    <span className="block text-[12px] font-semibold text-[#1d1d1f]">
                      {t.pairAppsLabel}{' '}
                      <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                    </span>
                    <div className="flex flex-col gap-1.5">
                      <input
                        id="pair-apple-url"
                        type="text"
                        list="pair-appstore-options"
                        value={pairAppleDraft}
                        onChange={e => {
                          setPairAppleDraft(e.target.value)
                          if (pairDraftError) setPairDraftError(null)
                        }}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            submitAppPairDraft()
                          }
                        }}
                        placeholder={
                          lang === 'ko'
                            ? 'App Store 링크 (https://apps.apple.com/.../id...)'
                            : 'App Store URL (https://apps.apple.com/.../id...)'
                        }
                        className="apple-input h-[34px] px-3 font-mono text-[11.5px]"
                      />
                      {props.appStorePairOptions.length > 0 && (
                        <datalist id="pair-appstore-options">
                          {props.appStorePairOptions.map(app => (
                            <option key={app.id} value={app.id}>
                              {app.name}
                            </option>
                          ))}
                        </datalist>
                      )}
                      <div className="flex items-center gap-1.5">
                        <input
                          id="pair-play-url"
                          type="text"
                          list="pair-playstore-options"
                          value={pairPlayDraft}
                          onChange={e => {
                            setPairPlayDraft(e.target.value)
                            if (pairDraftError) setPairDraftError(null)
                          }}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              submitAppPairDraft()
                            }
                          }}
                          placeholder={
                            lang === 'ko'
                              ? 'Google Play 링크 (https://play.google.com/...)'
                              : 'Google Play URL (https://play.google.com/...)'
                          }
                          className="apple-input h-[34px] px-3 font-mono text-[11.5px] flex-1"
                        />
                        {props.playStorePairOptions.length > 0 && (
                          <datalist id="pair-playstore-options">
                            {props.playStorePairOptions.map(app => (
                              <option key={app.id} value={app.id}>
                                {app.name}
                              </option>
                            ))}
                          </datalist>
                        )}
                        <button
                          type="button"
                          id="pair-apps-add-btn"
                          disabled={!pairAppleDraft.trim()}
                          onClick={submitAppPairDraft}
                          className="btn-secondary-pill !h-[34px] !px-3 !text-[12px] shrink-0"
                        >
                          + {lang === 'ko' ? '연결' : 'Pair'}
                        </button>
                      </div>
                    </div>
                    {(pairDraftError || props.pairAppsError) && (
                      <p className="text-[11.5px] text-[#b42318]">
                        {pairDraftError ?? t.invalidPairAppsWarning}
                      </p>
                    )}
                    {currentAppPairs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {currentAppPairs.map(pair => {
                          const iosName = props.appStorePairOptions.find(
                            a => a.id === pair.appStoreId
                          )?.name
                          const leftLabel = iosName
                            ? `${iosName} (${pair.appStoreId})`
                            : pair.appStoreId
                          return (
                            <span
                              key={`${pair.appStoreId}=${pair.playAppId}`}
                              className="inline-flex items-center gap-1.5 rounded-[8px] border border-black/[0.1] bg-[#fafafc] px-2.5 py-1 text-[11px] text-[#1d1d1f] max-w-full"
                            >
                              <span className="truncate font-mono max-w-[230px]">
                                {leftLabel} ↔ {pair.playAppId}
                              </span>
                              <button
                                type="button"
                                aria-label={`Remove ${pair.appStoreId} pair`}
                                onClick={() => removeAppPair(pair.appStoreId, pair.playAppId)}
                                className="text-[#6e6e73] hover:text-[#1d1d1f] text-[13px] leading-none bg-transparent border-0 cursor-pointer px-0.5"
                              >
                                ×
                              </button>
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {props.showAppStoreSection && (
              <div className="pt-2.5 border-t border-black/[0.07]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[12px] font-semibold text-[#1d1d1f]">
                    {t.storefrontsLabel}
                  </span>
                  <span className="text-[11px] text-[#6e6e73]">
                    {t.storefrontsLimit(props.effectiveCountries.length)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {props.displayedCountries.map(code => {
                    const selected = props.effectiveCountries.includes(code)
                    return (
                      <button
                        key={code}
                        type="button"
                        id={`country-${code}`}
                        aria-pressed={selected}
                        onClick={() => props.onToggleCountry(code)}
                        className={`option-chip h-[30px] px-3 uppercase ${selected ? 'option-chip-selected' : ''}`}
                      >
                        {code}
                      </button>
                    )
                  })}
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <input
                    id="custom-country"
                    type="text"
                    maxLength={2}
                    value={props.customCountryInput}
                    onChange={e =>
                      props.onChangeCustomCountryInput(e.target.value.replace(/[^a-z]/gi, ''))
                    }
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        props.onAddCustomCountry()
                      }
                    }}
                    placeholder="ISO (FR)"
                    aria-label={t.customCountryAria}
                    className="apple-input !w-[86px] h-[32px] px-2.5 font-mono text-[12px] uppercase"
                  />
                  <button
                    type="button"
                    id="add-custom-country"
                    disabled={
                      props.effectiveCountries.length >= 5 ||
                      !/^[a-z]{2}$/i.test(props.customCountryInput.trim())
                    }
                    onClick={props.onAddCustomCountry}
                    className="btn-secondary-pill !h-[32px] !px-3 !text-[12px]"
                  >
                    + {t.addCountryBtn}
                  </button>
                </div>
              </div>
            )}

            {props.showPlayStoreSection && (
              <div className="pt-2.5 border-t border-black/[0.07] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#1d1d1f]">
                    {t.playRegionLabel}
                  </span>
                  <select
                    id="play-lang"
                    value={props.effectivePlayLang}
                    onChange={e => props.onChangePlayLang(e.target.value)}
                    aria-label={t.playLangLabel}
                    className="h-[28px] rounded-[8px] border border-black/[0.14] bg-[#fafafc] px-2 font-mono text-[11.5px] uppercase text-[#1d1d1f]"
                  >
                    {Array.from(new Set([...POPULAR_PLAY_LANGS, props.effectivePlayLang])).map(
                      code => (
                        <option key={code} value={code}>
                          hl: {code}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...POPULAR_COUNTRIES, props.effectivePlayCountry])).map(
                    code => {
                      const selected = props.effectivePlayCountry === code
                      return (
                        <button
                          key={code}
                          type="button"
                          id={`play-country-${code}`}
                          aria-pressed={selected}
                          onClick={() => props.onChangePlayCountry(code)}
                          className={`option-chip h-[30px] px-3 uppercase ${selected ? 'option-chip-selected' : ''}`}
                        >
                          {code}
                        </button>
                      )
                    }
                  )}
                </div>
                {props.showSeparateCards && (
                  <div className="flex items-center justify-between gap-3 pt-1.5">
                    <span className="text-[12px] font-medium text-[#1d1d1f]">
                      {t.showDownloadsTitle}
                    </span>
                    <IosSwitch
                      id="show-downloads-toggle"
                      checked={props.showDownloads}
                      label={t.showDownloadsTitle}
                      onToggle={props.onToggleShowDownloads}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="pt-2.5 border-t border-black/[0.07] space-y-2.5">
              <div>
                <label
                  htmlFor="custom-title"
                  className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                >
                  {t.customTitleLabel}{' '}
                  <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                </label>
                <input
                  id="custom-title"
                  type="text"
                  maxLength={80}
                  value={props.customTitle}
                  onChange={e => props.onChangeCustomTitle(e.target.value)}
                  placeholder={t.customTitlePlaceholder}
                  className="apple-input h-[36px] px-3"
                />
              </div>
              <div>
                <label
                  htmlFor="exclude-apps"
                  className="block text-[12px] font-semibold text-[#1d1d1f] mb-1"
                >
                  {t.excludeLabel}{' '}
                  <span className="font-normal text-[#6e6e73]">{t.optionalTag}</span>
                </label>
                <input
                  id="exclude-apps"
                  type="text"
                  value={props.excludeInput}
                  onChange={e => props.onChangeExcludeInput(e.target.value)}
                  placeholder={t.excludePlaceholder}
                  className="apple-input h-[36px] px-3 font-mono text-[12px]"
                />
              </div>
              <div>
                <span className="block text-[12px] font-semibold text-[#1d1d1f] mb-1.5">
                  {t.hideFieldsLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {HIDE_OPTIONS.map(opt => {
                    const active = props.hideOptions.includes(opt)
                    return (
                      <button
                        key={opt}
                        type="button"
                        id={`hide-${opt}`}
                        aria-pressed={active}
                        onClick={() => props.onToggleHideOption(opt)}
                        className={`option-chip px-3 py-1 ${active ? 'option-chip-selected' : ''}`}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
