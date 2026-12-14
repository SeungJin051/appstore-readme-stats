export type PlaygroundLang = 'en' | 'ko'

export interface PlaygroundCopy {
  navConfigure: string
  navSetup: string
  navThemes: string
  subNavTitle: string
  subNavCustomize: string
  starCta: string
  heroTitle: string
  heroLead: string
  heroCaption: string
  ctaConfigure: string
  ctaGitHub: string
  jumpToSetup: string
  configTitle: string
  configSubtitle: string
  urlsLabel: string
  urlsDesc: string
  urlsHowToTitle: string
  urlsHowToApp: string
  urlsHowToDev: string
  urlsHowToPlay: string
  fetchingLive: string
  liveLoaded: (count: number) => string
  playDetected: (parts: string[]) => string
  playCorsNotice: string
  ignoredLabel: string
  usernameLabel: string
  usernamePlaceholder: string
  usernameHint: string
  usernameTargetPrefix: string
  invalidUsernameWarning: string
  advancedBranchToggle: string
  branchLabel: string
  branchHint: string
  storefrontsLabel: string
  storefrontsLimit: (count: number) => string
  playRegionLabel: string
  playRegionHint: string
  playLangLabel: string
  showDownloadsTitle: string
  showDownloadsDesc: string
  cardModeLabel: string
  cardModeSeparate: string
  cardModeUnified: string
  cardModeBoth: string
  cardModeHint: string
  pairAppsLabel: string
  pairAppsPlaceholder: string
  pairAppsHint: string
  invalidPairAppsWarning: string
  customTitleLabel: string
  customTitlePlaceholder: string
  optionalTag: string
  excludeLabel: string
  excludePlaceholder: string
  appearanceTitle: string
  previewSurfaceLabel: string
  surfaceLight: string
  surfaceDark: string
  coldStartTitle: string
  coldStartDesc: string
  hideFieldsLabel: string
  installTitle: string
  installSubtitle: string
  usernameReminder: string
  step1Title: string
  step1Desc: string
  step1Link: string
  copyYaml: string
  step2Title: string
  step2Desc: string
  step2Note: string
  step2ActionsLink: string
  step2PermsLink: string
  step3Title: string
  step3Desc: string
  step3Link: string
  tabPicture: string
  tabMarkdown: string
  tabSideBySide: string
  cardLinkLabel: string
  cardLinkRepo: string
  cardLinkAppStore: string
  includeAppLinksLabel: string
  appLinkStoreLabel: string
  pictureWorkflowWarning: (themes: string) => string
  invalidBranchWarning: string
  customCountryPlaceholder: string
  customCountryAria: string
  addCountryBtn: string
  copySnippet: string
  faqTitle: string
  faqs: Array<{ q: string; a: string }>
  footerLeftPrefix: string
  footerRight: string
  copiedSuffix: string
  copyFailed: string
  // Apple Bento README Kit Studio
  kitModulesTitle: string
  kitModulesDesc: string
  kitPresetAllDev: string
  kitPresetMobileKit: string
  kitPresetStoreOnly: string
  moduleHeader: string
  moduleGitHub: string
  moduleStack: string
  moduleStores: string
  profileCardTitle: string
  profileCardDesc: string
  profileNameLabel: string
  profileNamePlaceholder: string
  profileRoleLabel: string
  profileRolePlaceholder: string
  profileBioLabel: string
  profileBioPlaceholder: string
  profileStatusLabel: string
  profileStatusPlaceholder: string
  profileAvatarLabel: string
  profileAvatarDesc: string
  githubCardTitle: string
  githubCardDesc: string
  githubLiveLoading: string
  githubLiveLoaded: (username: string) => string
  githubLiveFallback: string
  githubTitleLabel: string
  githubTitlePlaceholder: string
  githubPrivateLabel: string
  githubPrivateDesc: string
  githubHideLabel: string
  moduleOss: string
  ossCardTitle: string
  ossCardDesc: string
  ossLiveLoading: string
  ossLiveLoaded: (repos: number, prs: number) => string
  ossLiveFallback: string
  ossSortLabel: string
  ossSortStars: string
  ossSortPrs: string
  ossTitleLabel: string
  ossTitlePlaceholder: string
  ossPickerLabel: string
  ossPickerReset: string
  ossIncludeLabel: string
  ossIncludePlaceholder: string
  ossExcludeLabel: string
  ossExcludePlaceholder: string
  stackCardTitle: string
  stackCardDesc: string
  stackInputLabel: string
  stackInputHint: string
  stackTitleLabel: string
  stackTitlePlaceholder: string
  stackSubtitleLabel: string
  stackSubtitlePlaceholder: string
  stackPresetMobile: string
  stackPresetWeb: string
  stackPresetBackend: string
  moduleMedia: string
  mediaCardTitle: string
  mediaCardDesc: string
  mediaInputLabel: string
  mediaInputHint: string
  mediaLayoutLabel: string
  mediaLayoutCard: string
  mediaLayoutWide: string
  mediaIntervalLabel: string
  mediaPresetSingle: string
  mediaPresetCarousel: string
  mediaInvalidWarning: string
  mediaDropTitle: string
  mediaDropSubtitle: string
  mediaProcessing: string
  mediaDownloadSvg: string
  mediaDownloadHint: string
  mediaUploadRepoLink: string
  moduleWeb: string
  webCardTitle: string
  webCardDesc: string
  webInputLabel: string
  webInputHint: string
  webUrlPlaceholder: string
  webAddBtn: string
  webLoadingBadge: string
  webLoadedBadge: string
  webFallbackBadge: string
  webCustomizeToggle: string
  webOverrideTitle: string
  webOverrideDesc: string
  webOverrideImage: string
  webMaxHint: string
  webLayoutLabel: string
  webLayoutCard: string
  webLayoutWide: string
  webPresetDual: string
  webPresetWide: string
  webInvalidWarning: string
  emptyKitHint: string
}

export const PLAYGROUND_COPY: Record<PlaygroundLang, PlaygroundCopy> = {
  en: {
    navConfigure: 'Configure',
    navSetup: 'Setup Guide',
    navThemes: 'Themes',
    subNavTitle: 'appstore-readme-stats',
    subNavCustomize: 'Customize',
    starCta: 'GitHub',
    heroTitle: 'App Store README Stats',
    heroLead:
      'Build an Apple-styled GitHub README Kit — Profile Header, GitHub Stats, Tech Stack, Web OG Cards & Mobile Stores.',
    heroCaption:
      'Runs 100% zero-server inside GitHub Actions. No 503 downtime, no hosted backend, no .p8 or Play Console keys.',
    ctaConfigure: 'Configure',
    ctaGitHub: 'GitHub',
    jumpToSetup: 'Get Setup Code ↓',
    configTitle: 'Configure',
    configSubtitle:
      'Toggle any Apple Bento modules below to live-preview your profile and generate ready-to-paste workflow & README code.',
    urlsLabel: 'App Store & Google Play URLs or IDs',
    urlsDesc:
      'Mix App Store developer/app links with Google Play developer/app links or package IDs on separate lines.',
    urlsHowToTitle: 'Supported links & IDs:',
    urlsHowToApp:
      'App Store app → .../app/.../id6473753684 (or developer .../developer/.../id123456)',
    urlsHowToDev: 'Google Play app → play.google.com/store/apps/details?id=com.anthropic.claude',
    urlsHowToPlay:
      'Google Play developer → .../store/apps/dev?id=5700313618786177705 or .../developer?id=Name',
    fetchingLive: 'Fetching live App Store metadata…',
    liveLoaded: count => `Live App Store preview loaded (${count} ${count === 1 ? 'app' : 'apps'})`,
    playDetected: parts => `Google Play configured: ${parts.join(' · ')}`,
    playCorsNotice:
      'Zero-server preview: play.google.com blocks browser CORS, so live Play Store numbers are fetched automatically on your first GitHub Action run (~15s).',
    ignoredLabel: 'Ignored:',
    usernameLabel: 'GitHub Username',
    usernamePlaceholder: 'Your GitHub username',
    usernameHint: 'Your exact public profile repo handle (e.g. octocat for octocat/octocat)',
    usernameTargetPrefix: 'Target profile repo:',
    invalidUsernameWarning: 'Invalid GitHub username — enter your exact handle without spaces.',
    advancedBranchToggle: 'Advanced: SVG storage branch',
    branchLabel: 'SVG Storage Branch',
    branchHint:
      'Auto-created by GitHub Actions so your main branch stays clean. Leave default unless needed.',
    storefrontsLabel: 'App Store Storefronts',
    storefrontsLimit: count => `${count} / 5 selected`,
    playRegionLabel: 'Google Play Region (gl)',
    playRegionHint: 'Single region only — Google Play counts are global.',
    playLangLabel: 'Language (hl)',
    showDownloadsTitle: 'Google Play Downloads (Optional)',
    showDownloadsDesc:
      'Off by default for 100% symmetry with App Store cards. Turn on to show Play download counts (e.g. 50M+).',
    cardModeLabel: 'Cross-Platform Card Mode',
    cardModeSeparate: 'Separate (2 Cards)',
    cardModeUnified: 'Unified (1 Card)',
    cardModeBoth: 'Both',
    cardModeHint:
      'Unified merges App Store & Google Play into one mobile-{theme}.svg with automatic same-app deduplication.',
    pairAppsLabel: 'Pair Apps Across Stores',
    pairAppsPlaceholder: '6473753684=com.anthropic.claude',
    pairAppsHint:
      'Only needed when the same app has completely different names across App Store & Google Play (comma-separated).',
    invalidPairAppsWarning:
      'Use AppStoreID=com.package.name pairs separated by commas (e.g. 6473753684=com.anthropic.claude).',
    customTitleLabel: 'Custom Title',
    customTitlePlaceholder: 'Your Name',
    optionalTag: '(optional)',
    excludeLabel: 'Exclude App IDs',
    excludePlaceholder: '123456789, com.example.app',
    appearanceTitle: 'Appearance',
    previewSurfaceLabel: 'Preview Surface',
    surfaceLight: 'Light README',
    surfaceDark: 'Dark README',
    coldStartTitle: 'Early App Preview (< 3 Reviews)',
    coldStartDesc:
      'Preview how apps with fewer than 3 reviews show release year and version instead of ratings.',
    hideFieldsLabel: 'Hide Fields',
    installTitle: 'Setup',
    installSubtitle:
      'Add the workflow to your public profile repository (username/username), run it once, and paste the snippet.',
    usernameReminder: 'Enter your exact GitHub Username above to unlock 1-click GitHub links.',
    step1Title: '1. Create .github/workflows/appstore-stats.yml',
    step1Desc:
      'Click "Create file on GitHub ↗" to open GitHub with the path and YAML pre-filled — just commit to main (any .github/workflows/*.yml filename also auto-runs on commit).',
    step1Link: 'Create file on GitHub ↗',
    copyYaml: 'Copy YAML',
    step2Title: '2. Wait ~15s for the first run (or run manually)',
    step2Desc:
      'Committing Step 1 starts the workflow automatically and creates the SVG branch in ~15 seconds. To refresh manually, open Actions → Update App Store Stats → "Run workflow" (avoid "Re-run all jobs" after editing YAML — that re-runs the old commit).',
    step2Note:
      'If the job fails with 403 Permission denied, enable "Read and write permissions" under Settings → Actions → General.',
    step2ActionsLink: 'Open Actions tab ↗',
    step2PermsLink: 'Check Actions permissions ↗',
    step3Title: '3. Embed in your profile README.md',
    step3Desc:
      'Default 1-line Markdown uses appstore-auto.svg / playstore-auto.svg / mobile-auto.svg (adapts automatically to OS dark/light mode). Switch to "GitHub Theme Sync" if your GitHub theme differs from your OS.',
    step3Link: 'Edit README.md on GitHub ↗',
    tabPicture: 'GitHub Theme Sync (<picture>)',
    tabMarkdown: 'Markdown (1-Line Auto)',
    tabSideBySide: '2-Column Side-by-Side',
    cardLinkLabel: 'Card click link:',
    cardLinkRepo: 'Project Repo',
    cardLinkAppStore: 'Store Page',
    includeAppLinksLabel: 'Add Store app chips under card',
    appLinkStoreLabel: 'App link store:',
    pictureWorkflowWarning: themes =>
      `Note: <picture> mode updated Step 1 YAML to themes: '${themes}'. If you already ran the workflow, update Step 1 and re-run once.`,
    invalidBranchWarning: 'Invalid branch name — using "appstore-stats".',
    customCountryPlaceholder: 'FR',
    customCountryAria: 'Add 2-letter ISO country code (e.g. FR)',
    addCountryBtn: 'Add',
    copySnippet: 'Copy Snippet',
    faqTitle: 'Quick troubleshooting',
    faqs: [
      {
        q: 'Image shows a broken icon in README',
        a: 'Check 4 things: (1) Exact GitHub username in the URL (username/username — typos return 404), (2) the profile repo is Public, (3) the workflow succeeded and created the appstore-stats branch, and (4) the SVG filename matches themes: in Step 1.',
      },
      {
        q: 'My regional app (e.g. Korea-only) is not found',
        a: 'App Store defaults to US — select "KR" in Storefronts above. For Google Play, set Region (gl) to your country (e.g. KR) and verify your package name.',
      },
      {
        q: 'Updated apps/YAML, but the card still shows old data',
        a: 'Commit your workflow file or click "Run workflow" on main in the Actions tab (do not click "Re-run all jobs" on an old run, which re-uses the old commit). Append ?v=2 to the SVG URL to bypass GitHub image cache.',
      },
    ],
    footerLeftPrefix: 'MIT License · Open source by',
    footerRight:
      'App Store is a service mark of Apple Inc. Google Play is a trademark of Google LLC. Not affiliated with Apple or Google.',
    copiedSuffix: 'copied',
    copyFailed: 'Copy failed — please copy manually',
    kitModulesTitle: 'Card Modules',
    kitModulesDesc:
      'Mix and match Apple-styled SVG cards for any developer — zero-server GitHub Stats, Profile Header, Tech Stack, and Mobile Store portfolios.',
    kitPresetAllDev: 'General Dev',
    kitPresetMobileKit: 'Mobile Dev',
    kitPresetStoreOnly: 'Store Only',
    moduleHeader: 'Profile Header',
    moduleGitHub: 'GitHub Stats',
    moduleStack: 'Tech Stack',
    moduleStores: 'Store Apps',
    profileCardTitle: 'Profile Header',
    profileCardDesc: 'Wide 868×136 Apple editorial banner aligned cleanly above two 430px cards.',
    profileNameLabel: 'Display Name',
    profileNamePlaceholder: 'Alex Kim',
    profileRoleLabel: 'Role / Headline',
    profileRolePlaceholder: 'Full-Stack & Mobile Engineer',
    profileBioLabel: 'Short Bio',
    profileBioPlaceholder: 'iOS apps and open-source developer tools.',
    profileStatusLabel: 'Location / Note',
    profileStatusPlaceholder: 'Seoul, KR',
    profileAvatarLabel: 'Include GitHub Avatar Squircle',
    profileAvatarDesc:
      'Fetches and base64-inlines your GitHub profile photo into an Apple squircle.',
    githubCardTitle: 'GitHub Stats (Zero-Server)',
    githubCardDesc:
      'Replaces hosted github-readme-stats with a zero-server Action SVG — no 503 downtime or shared rate limits.',
    githubLiveLoading: 'Fetching live GitHub profile…',
    githubLiveLoaded: username => `Live GitHub preview loaded (@${username})`,
    githubLiveFallback:
      'Showing sample stats — enter your GitHub Username to preview live repos, stars, and top languages (commits & PRs populate via GraphQL inside GitHub Actions).',
    githubTitleLabel: 'Custom Card Title',
    githubTitlePlaceholder: 'Auto (GitHub Name)',
    githubPrivateLabel: 'Include Private Contributions',
    githubPrivateDesc:
      'Includes restricted private contribution counts when your workflow token has access.',
    githubHideLabel: 'Hide GitHub Metrics',
    moduleOss: 'Open Source',
    ossCardTitle: 'Open Source Contributions',
    ossCardDesc:
      'Automatically showcases external open-source repositories where you have merged pull requests (excludes your own repos).',
    ossLiveLoading: 'Fetching merged open-source PRs…',
    ossLiveLoaded: (repos, prs) => `Live contributions loaded (${repos} repos · ${prs} merged PRs)`,
    ossLiveFallback:
      'Showing sample OSS projects — enter your GitHub Username above to preview your real merged external PRs live.',
    ossSortLabel: 'Sort Repositories By',
    ossSortStars: 'Most Stars',
    ossSortPrs: 'Most PRs',
    ossTitleLabel: 'Card Title',
    ossTitlePlaceholder: 'Open Source',
    ossPickerLabel: 'Keep Only Selected Repos',
    ossPickerReset: 'Show all',
    ossIncludeLabel: 'Keep Only Repos',
    ossIncludePlaceholder: 'facebook/react, vercel/next.js',
    ossExcludeLabel: 'Exclude Repos or Orgs',
    ossExcludePlaceholder: 'owner/repo, some-org',
    stackCardTitle: 'Tech Stack (Liquid Glass)',
    stackCardDesc:
      'List technologies separated by commas, or group them using "Group: A, B | Group2: C, D" — rendered with inline SVG stack icons in Apple Liquid Glass badges.',
    stackInputLabel: 'Technologies',
    stackInputHint: 'Up to 3 grouped rows or 16 flat Liquid Glass badges with inline SVG logos.',
    stackTitleLabel: 'Card Title',
    stackTitlePlaceholder: 'Tech Stack',
    stackSubtitleLabel: 'Right Subtitle',
    stackSubtitlePlaceholder: 'Auto (count)',
    stackPresetMobile: 'Mobile + Full-Stack',
    stackPresetWeb: 'Frontend / Full-Stack',
    stackPresetBackend: 'Backend / AI',
    moduleMedia: 'Photo & Media',
    mediaCardTitle: 'Photo & Carousel',
    mediaCardDesc:
      'Drop 1 local photo for a calm standalone card, or 2–4 photos for a pure-CSS README carousel with captions underneath.',
    mediaInputLabel: 'Or paste image URLs / GitHub pasted markdown (1 per line)',
    mediaInputHint:
      'Accepts https:// URLs, GitHub pasted ![image](https://...) markdown, or repo paths like assets/desk.jpg.',
    mediaLayoutLabel: 'Card Width',
    mediaLayoutCard: 'Card (2-Col)',
    mediaLayoutWide: 'Full Width (100%)',
    mediaIntervalLabel: 'Slide interval (sec)',
    mediaPresetSingle: 'Single Photo',
    mediaPresetCarousel: '3-Slide Carousel',
    mediaInvalidWarning:
      'Use https:// URLs, GitHub pasted image markdown, or relative .png/.jpg paths (e.g. assets/photo.jpg).',
    mediaDropTitle: 'Drop photos here or click to browse',
    mediaDropSubtitle:
      '1–4 photos (PNG, JPG, WebP) · Compressed locally in your browser (never uploaded)',
    mediaProcessing: 'Optimizing photo locally…',
    mediaDownloadSvg: 'Download Standalone SVG',
    mediaDownloadHint:
      'Already contains your photos as Base64 — commit directly to your repo with zero URLs or Action needed, or upload photos to assets/ for Action automation.',
    mediaUploadRepoLink: 'Upload photos to repo ↗',
    moduleWeb: 'Web OG Cards',
    webCardTitle: 'Web Projects (Apple OG Cards)',
    webCardDesc:
      'Just paste a website or GitHub repo URL — title, description, OG image, and favicon are parsed automatically into clickable Apple share cards.',
    webInputLabel: 'Add Website URL (up to 4)',
    webInputHint:
      'Enter just the link (e.g. linear.app or github.com/owner/repo). GitHub Actions also scrapes live OG metadata on every run.',
    webUrlPlaceholder: 'https://linear.app or github.com/owner/repo',
    webAddBtn: 'Add',
    webLoadingBadge: 'Parsing OG…',
    webLoadedBadge: 'OG parsed',
    webFallbackBadge: 'Fetched on Action run',
    webCustomizeToggle: 'Customize title, description, or image (optional)',
    webOverrideTitle: 'Custom title (leave empty for auto)',
    webOverrideDesc: 'Custom description (leave empty for auto)',
    webOverrideImage: 'Custom image URL (leave empty for auto)',
    webMaxHint: 'Maximum 4 web project cards reached.',
    webLayoutLabel: 'Card Layout',
    webLayoutCard: 'Card (2-Col)',
    webLayoutWide: 'Wide (100%)',
    webPresetDual: '2-Column Sample',
    webPresetWide: 'Wide Showcase Sample',
    webInvalidWarning: 'Enter a valid public website URL (e.g. https://linear.app).',
    emptyKitHint: 'Enable at least one card module above to preview and generate setup snippets.',
  },
  ko: {
    navConfigure: '설정',
    navSetup: '적용 방법',
    navThemes: '테마 추가',
    subNavTitle: 'appstore-readme-stats',
    subNavCustomize: '편집',
    starCta: 'GitHub',
    heroTitle: 'App Store README Stats',
    heroLead:
      '프로필 헤더, GitHub 통계, 기술 스택, 웹 프로젝트 카드, 앱 스토어 지표까지 Apple 스타일 GitHub README 카드를 한 번에 구성하세요.',
    heroCaption:
      'GitHub Actions만으로 동작하는 100% 무서버 구조입니다. 서버 중단, .p8 키, Play Console 인증이 필요 없습니다.',
    ctaConfigure: '설정하기',
    ctaGitHub: 'GitHub',
    jumpToSetup: '적용 코드 보기 ↓',
    configTitle: '카드 설정',
    configSubtitle:
      '원하는 카드를 켜고 설정하면 실시간 미리보기와 워크플로·README 코드가 바로 생성됩니다.',
    urlsLabel: 'App Store · Google Play 링크 또는 ID',
    urlsDesc:
      'App Store 링크/ID와 Google Play 링크/패키지명을 줄바꿈으로 함께 입력하면 자동으로 구분합니다.',
    urlsHowToTitle: '지원하는 링크 및 ID:',
    urlsHowToApp: 'App Store 앱/개발자 → .../id6473753684 또는 .../developer/.../id123456',
    urlsHowToDev: 'Google Play 앱 → play.google.com/store/apps/details?id=com.anthropic.claude',
    urlsHowToPlay:
      'Google Play 개발자 → .../store/apps/dev?id=5700313618786177705 또는 .../developer?id=개발자명',
    fetchingLive: 'App Store 데이터를 불러오는 중…',
    liveLoaded: count => `App Store 실시간 조회 완료 (${count}개 앱)`,
    playDetected: parts => `Google Play 인식됨: ${parts.join(' · ')}`,
    playCorsNotice:
      '무서버 미리보기 안내: play.google.com은 브라우저 CORS를 차단하므로, 실제 Google Play 지표는 GitHub Action 첫 실행(~15초) 시 자동 수집됩니다.',
    ignoredLabel: '인식되지 않은 입력:',
    usernameLabel: 'GitHub 아이디',
    usernamePlaceholder: 'GitHub 아이디 입력',
    usernameHint: 'Public 프로필 레포의 아이디를 입력하세요 (예: octocat/octocat → octocat)',
    usernameTargetPrefix: '대상 프로필 레포:',
    invalidUsernameWarning:
      '올바르지 않은 GitHub 아이디입니다 — 공백 없이 정확한 아이디를 입력해 주세요.',
    advancedBranchToggle: '고급 설정: SVG 저장 브랜치',
    branchLabel: 'SVG 저장 브랜치',
    branchHint:
      'GitHub Actions가 생성된 SVG만 저장하기 위해 자동으로 만드는 브랜치입니다. 특별한 이유가 없다면 기본값을 유지하세요.',
    storefrontsLabel: 'App Store 조회 국가',
    storefrontsLimit: count => `${count} / 5 선택`,
    playRegionLabel: 'Google Play 국가 (gl)',
    playRegionHint: 'Google Play 지표는 글로벌 기준이므로 단일 국가만 선택합니다.',
    playLangLabel: '표시 언어 (hl)',
    showDownloadsTitle: 'Google Play 다운로드 수 표시 (선택)',
    showDownloadsDesc:
      'App Store 카드와 구성을 맞추기 위해 기본값은 꺼져 있습니다. 켜면 다운로드 수(예: 50M+)가 함께 표시됩니다.',
    cardModeLabel: '양대 마켓 표시 방식',
    cardModeSeparate: '카드 2장 분리',
    cardModeUnified: '카드 1장 통합',
    cardModeBoth: '모두 생성 (3장)',
    cardModeHint:
      '통합 모드는 같은 앱을 자동으로 합쳐 App Store · Google Play 통합 카드(mobile-{theme}.svg) 1장으로 만듭니다.',
    pairAppsLabel: '수동 앱 연결 (선택)',
    pairAppsPlaceholder: '6473753684=com.anthropic.claude',
    pairAppsHint: '양대 마켓의 앱 이름이 완전히 다를 때만 쉼표로 구분해 수동 연결하세요.',
    invalidPairAppsWarning:
      'AppStore숫자ID=패키지명 형식으로 쉼표 구분 입력해 주세요 (예: 6473753684=com.anthropic.claude).',
    customTitleLabel: '카드 제목',
    customTitlePlaceholder: '표시할 이름',
    optionalTag: '(선택)',
    excludeLabel: '제외할 앱 ID',
    excludePlaceholder: '123456789, com.example.app',
    appearanceTitle: '카드 테마',
    previewSurfaceLabel: '미리보기 배경',
    surfaceLight: '라이트 배경',
    surfaceDark: '다크 배경',
    coldStartTitle: '초기 앱 미리보기 (리뷰 3개 미만)',
    coldStartDesc: '리뷰가 3개 미만일 때 별점 대신 버전과 출시 연도로 표시되는 화면을 확인합니다.',
    hideFieldsLabel: '숨길 항목',
    installTitle: '적용 방법',
    installSubtitle:
      'Public 프로필 레포(아이디/아이디)에 워크플로를 추가하고, 첫 실행이 끝나면 README에 붙여넣으세요.',
    usernameReminder: '위에서 GitHub 아이디를 입력하면 바로가기 버튼이 활성화됩니다.',
    step1Title: '1. 워크플로 파일 추가',
    step1Desc:
      '"GitHub에서 파일 만들기 ↗"를 누르면 경로(.github/workflows/appstore-stats.yml)와 YAML이 자동으로 채워집니다. 그대로 커밋하면 바로 실행됩니다.',
    step1Link: 'GitHub에서 파일 만들기 ↗',
    copyYaml: 'YAML 복사',
    step2Title: '2. 첫 실행 확인 (약 15초)',
    step2Desc:
      '1단계 파일을 커밋하면 Actions가 자동 실행되어 SVG 브랜치를 생성합니다. 설정을 바꾼 뒤 수동 갱신할 때는 Actions 탭의 "Run workflow"를 사용하세요.',
    step2Note:
      '403 권한 오류가 발생하면 Settings → Actions → General에서 "Read and write permissions"를 켜주세요.',
    step2ActionsLink: 'Actions 탭 열기 ↗',
    step2PermsLink: '권한 설정 확인 ↗',
    step3Title: '3. 프로필 README.md에 붙여넣기',
    step3Desc:
      '기본 마크다운은 OS 라이트/다크 모드에 자동 반응합니다. GitHub 테마 설정과 정확히 맞추려면 "GitHub 테마 연동 (<picture>)" 탭을 선택하세요.',
    step3Link: 'GitHub에서 README 수정 ↗',
    tabPicture: 'GitHub 테마 연동 (<picture>)',
    tabMarkdown: 'Markdown (자동 전환)',
    tabSideBySide: '2열 나란히 배치',
    cardLinkLabel: '카드 클릭 이동:',
    cardLinkRepo: '프로젝트 레포',
    cardLinkAppStore: '스토어 페이지',
    includeAppLinksLabel: '카드 아래 스토어 링크 버튼 추가',
    appLinkStoreLabel: '앱별 스토어:',
    pictureWorkflowWarning: themes =>
      `안내: <picture> 모드는 1단계 YAML의 themes: '${themes}'가 필요합니다. 이미 워크플로를 실행했다면 1단계 YAML을 수정한 뒤 한 번 더 실행해 주세요.`,
    invalidBranchWarning: '올바르지 않은 브랜치명입니다 — 기본값 "appstore-stats"를 사용합니다.',
    customCountryPlaceholder: 'FR',
    customCountryAria: '2자리 ISO 국가 코드 추가 (예: FR)',
    addCountryBtn: '추가',
    copySnippet: '코드 복사',
    faqTitle: '자주 묻는 질문',
    faqs: [
      {
        q: 'README에 이미지가 깨져서 표시돼요',
        a: '4가지를 확인해 주세요: ① 이미지 URL의 GitHub 아이디 오타 여부, ② 프로필 레포가 Public인지, ③ Actions 실행이 성공해 appstore-stats 브랜치가 생성됐는지, ④ SVG 파일명이 YAML의 themes 값과 일치하는지 확인하세요.',
      },
      {
        q: '한국 스토어에만 출시한 앱이 검색되지 않아요',
        a: 'App Store는 기본값이 미국(US)이므로 조회 국가에서 KR을 선택하세요. Google Play는 국가(gl)를 KR로 설정하고 패키지명을 확인해 주세요.',
      },
      {
        q: '설정을 바꿨는데 카드가 예전 그대로예요',
        a: '워크플로 커밋 시 자동 실행되거나 Actions 탭에서 "Run workflow"로 새로 실행해야 합니다(이전 기록의 "Re-run all jobs"는 과거 커밋을 재실행합니다). 캐시가 남아 있으면 URL 끝에 ?v=2를 붙여 갱신하세요.',
      },
    ],
    footerLeftPrefix: 'MIT 라이선스 · 오픈소스:',
    footerRight:
      'App Store는 Apple Inc.의 서비스 상표이며 Google Play는 Google LLC의 상표입니다. 본 프로젝트는 Apple 및 Google과 제휴되어 있지 않습니다.',
    copiedSuffix: '복사됨',
    copyFailed: '복사에 실패했습니다 — 코드 박스 내용을 직접 복사해 주세요',
    kitModulesTitle: '포함할 카드',
    kitModulesDesc:
      '프로필에 넣고 싶은 카드만 켜서 조합하세요. 앱 스토어가 없는 일반 개발자도 바로 사용할 수 있습니다.',
    kitPresetAllDev: '일반 개발자',
    kitPresetMobileKit: '모바일 개발자',
    kitPresetStoreOnly: '스토어만',
    moduleHeader: '프로필 헤더',
    moduleGitHub: 'GitHub 통계',
    moduleStack: '기술 스택',
    moduleStores: '앱 스토어',
    profileCardTitle: '프로필 헤더',
    profileCardDesc: '2열 카드(430px × 2) 위에 딱 맞게 정렬되는 868×136 상단 배너입니다.',
    profileNameLabel: '표시 이름',
    profileNamePlaceholder: '홍길동 / Alex Kim',
    profileRoleLabel: '직군 / 한 줄 타이틀',
    profileRolePlaceholder: 'Full-Stack & Mobile Engineer',
    profileBioLabel: '한 줄 소개',
    profileBioPlaceholder: 'iOS 앱과 오픈소스 개발자 도구를 만듭니다.',
    profileStatusLabel: '위치 / 보조 메모',
    profileStatusPlaceholder: 'Seoul, KR',
    profileAvatarLabel: 'GitHub 프로필 사진 표시',
    profileAvatarDesc: 'GitHub 아바타를 Base64로 인라인해 Apple 스쿼클 형태로 표시합니다.',
    githubCardTitle: 'GitHub 통계 (무서버)',
    githubCardDesc:
      '외부 서버 중단(503)이나 공용 API 한도 걱정 없이 GitHub Actions로 직접 생성하는 통계 카드입니다.',
    githubLiveLoading: 'GitHub 프로필 조회 중…',
    githubLiveLoaded: username => `GitHub 실시간 미리보기 완료 (@${username})`,
    githubLiveFallback:
      '샘플 지표 표시 중 — GitHub 아이디를 입력하면 실제 Stars·Repos·주요 언어가 반영됩니다 (Commits·PR은 Actions 실행 시 GraphQL로 자동 수집).',
    githubTitleLabel: '카드 제목',
    githubTitlePlaceholder: '자동 (GitHub 이름)',
    githubPrivateLabel: '비공개(Private) 기여 포함',
    githubPrivateDesc: '워크플로 토큰 권한이 있을 때 비공개 기여 횟수를 함께 집계합니다.',
    githubHideLabel: '숨길 항목',
    moduleOss: '오픈소스 기여',
    ossCardTitle: '오픈소스 기여',
    ossCardDesc:
      '내 레포를 제외하고 내가 PR을 머지한 외부 오픈소스 프로젝트를 오너 아바타·스타 수·기여 PR 수와 함께 자동으로 보여줍니다.',
    ossLiveLoading: '외부 오픈소스 기여 내역 조회 중…',
    ossLiveLoaded: (repos, prs) => `실시간 기여 내역 조회 완료 (${repos}개 레포 · PR ${prs}건)`,
    ossLiveFallback:
      '샘플 오픈소스 표시 중 — 위에서 GitHub 아이디를 입력하면 실제로 기여한 외부 오픈소스 목록을 실시간으로 미리볼 수 있습니다.',
    ossSortLabel: '정렬 기준',
    ossSortStars: '스타 많은 순',
    ossSortPrs: 'PR 많은 순',
    ossTitleLabel: '카드 제목',
    ossTitlePlaceholder: 'Open Source',
    ossPickerLabel: '표시할 레포 선택 (원하는 것만 남기기)',
    ossPickerReset: '전체 표시',
    ossIncludeLabel: '표시할 레포만 지정',
    ossIncludePlaceholder: 'facebook/react, vercel/next.js',
    ossExcludeLabel: '제외할 레포 또는 조직',
    ossExcludePlaceholder: 'owner/repo, some-org',
    stackCardTitle: '기술 스택',
    stackCardDesc:
      '쉼표로 나열하거나 "Mobile: Swift, Kotlin | Web: TypeScript, React"처럼 그룹을 나누면 브랜드 아이콘이 포함된 글래스 뱃지로 렌더링됩니다.',
    stackInputLabel: '기술 목록',
    stackInputHint: '그룹형 최대 3행 또는 단일 목록 최대 16개까지 지원합니다.',
    stackTitleLabel: '카드 제목',
    stackTitlePlaceholder: 'Tech Stack',
    stackSubtitleLabel: '우측 보조 텍스트',
    stackSubtitlePlaceholder: '자동 (개수 표시)',
    stackPresetMobile: '모바일 + 풀스택',
    stackPresetWeb: '프론트 / 풀스택',
    stackPresetBackend: '백엔드 / AI',
    moduleMedia: '사진 · 캐러셀',
    mediaCardTitle: '사진 · 캐러셀',
    mediaCardDesc:
      '사진 1장은 차분한 단독 카드로, 2~4장을 올리면 설명이 함께 전환되는 순수 CSS 캐러셀 카드로 만들어집니다.',
    mediaInputLabel: '또는 이미지 URL / GitHub 붙여넣기 문법 직접 입력 (1줄당 1장)',
    mediaInputHint:
      'https:// URL, GitHub에서 드래그해 나온 ![image](https://...) 문법, 레포 경로(assets/desk.jpg)를 모두 지원합니다.',
    mediaLayoutLabel: '카드 너비',
    mediaLayoutCard: '2열 카드',
    mediaLayoutWide: '전체 너비 (100%)',
    mediaIntervalLabel: '슬라이드 전환 간격(초)',
    mediaPresetSingle: '단독 사진 예시',
    mediaPresetCarousel: '3장 캐러셀 예시',
    mediaInvalidWarning:
      'https:// URL, GitHub 이미지 마크다운, 또는 레포 상대경로(.png/.jpg)를 입력해 주세요.',
    mediaDropTitle: '내 사진을 여기에 끌어놓거나 클릭해서 선택',
    mediaDropSubtitle:
      '최대 4장 (PNG, JPG, WebP) · 브라우저 안에서만 압축되며 서버로 전송되지 않습니다',
    mediaProcessing: '사진을 최적화하는 중…',
    mediaDownloadSvg: '완성된 SVG 바로 다운로드',
    mediaDownloadHint:
      '사진이 Base64로 포함된 완성 SVG입니다. URL이나 Action 없이 바로 레포에 올려 쓰거나, Action 자동화를 원하면 아래 버튼으로 assets/ 폴더에 사진을 올려두세요.',
    mediaUploadRepoLink: '레포에 사진 올리기 ↗',
    moduleWeb: '웹 프로젝트',
    webCardTitle: '웹 프로젝트 카드',
    webCardDesc:
      '서비스 링크나 GitHub 레포 URL만 넣으면 OG 썸네일·파비콘·제목·설명을 자동으로 불러와 클릭 이동되는 카드로 만들어집니다.',
    webInputLabel: '서비스 링크 추가 (최대 4개)',
    webInputHint:
      'URL만 붙여넣고 추가하세요 (예: linear.app, github.com/owner/repo). GitHub Action 실행 시에도 최신 OG 정보를 자동 수집합니다.',
    webUrlPlaceholder: 'https://linear.app 또는 github.com/owner/repo',
    webAddBtn: '추가',
    webLoadingBadge: 'OG 불러오는 중…',
    webLoadedBadge: 'OG 자동 파싱됨',
    webFallbackBadge: 'Action에서 수집',
    webCustomizeToggle: '제목 · 설명 · 썸네일 직접 수정 (선택)',
    webOverrideTitle: '제목 (비우면 자동 파싱)',
    webOverrideDesc: '설명 (비우면 자동 파싱)',
    webOverrideImage: '썸네일 이미지 URL (비우면 자동 파싱)',
    webMaxHint: '웹 프로젝트 카드는 최대 4개까지 추가할 수 있습니다.',
    webLayoutLabel: '카드 형태',
    webLayoutCard: '2열 세로형',
    webLayoutWide: '전체 너비 (100%)',
    webPresetDual: '2열 예시 보기',
    webPresetWide: '와이드 예시 보기',
    webInvalidWarning: '올바른 공개 웹사이트 주소를 입력해 주세요 (예: https://linear.app).',
    emptyKitHint: '위에서 카드를 1개 이상 켜면 미리보기와 적용 코드가 생성됩니다.',
  },
}
