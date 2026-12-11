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
  moduleWeb: string
  webCardTitle: string
  webCardDesc: string
  webInputLabel: string
  webInputHint: string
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
    kitModulesTitle: 'Apple Bento README Kit',
    kitModulesDesc:
      'Mix and match Apple-styled SVG cards for any developer — zero-server GitHub Stats, Profile Header, Tech Stack, and Mobile Store portfolios.',
    kitPresetAllDev: 'All Developers Kit',
    kitPresetMobileKit: 'Full Mobile Kit',
    kitPresetStoreOnly: 'App Store Only',
    moduleHeader: 'Profile Header',
    moduleGitHub: 'GitHub Stats',
    moduleStack: 'Tech Stack',
    moduleStores: 'App Store / Play',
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
    moduleMedia: 'Photo / Carousel',
    mediaCardTitle: 'Photo & Carousel Showcase',
    mediaCardDesc:
      'Add 1 photo for a framed standalone card (regular or 100% full width), or 2–4 lines for a pure-CSS README carousel with descriptions underneath.',
    mediaInputLabel: 'Slides (1 per line: image_url_or_path :: Title :: Description)',
    mediaInputHint:
      'Supports https:// PNG/JPG URLs or repo paths like assets/desk.jpg (base64-inlined by GitHub Actions).',
    mediaLayoutLabel: 'Card Width',
    mediaLayoutCard: 'Card (495px)',
    mediaLayoutWide: 'Full Width (100%)',
    mediaIntervalLabel: 'Slide interval (sec)',
    mediaPresetSingle: 'Single Photo',
    mediaPresetCarousel: '3-Slide Carousel',
    mediaInvalidWarning:
      'Use https:// URLs or relative .png/.jpg paths (e.g. assets/photo.jpg :: Title :: Description).',
    moduleWeb: 'Web Projects (OG)',
    webCardTitle: 'Web Projects (Apple OG Cards)',
    webCardDesc:
      'Paste website URLs (1–4 lines). GitHub Actions auto-fetches OG preview image, title, description, and favicon into individual clickable Apple share cards.',
    webInputLabel: 'Web Project URLs (1 per line: url :: Optional Title :: Optional Description)',
    webInputHint:
      'Each URL generates its own clickable card (web-1, web-2…) so visitors jump straight to each live site.',
    webLayoutLabel: 'Card Layout',
    webLayoutCard: 'Vertical Card (495px)',
    webLayoutWide: 'Wide Editorial (100%)',
    webPresetDual: '2-Column Sample',
    webPresetWide: 'Wide Showcase Sample',
    webInvalidWarning: 'Enter public https:// website URLs (e.g. https://myapp.dev).',
    emptyKitHint: 'Enable at least one card module above to preview and generate setup snippets.',
  },
  ko: {
    navConfigure: '설정하기',
    navSetup: '적용 가이드',
    navThemes: '테마 추가',
    subNavTitle: 'appstore-readme-stats',
    subNavCustomize: '커스터마이즈',
    starCta: 'GitHub',
    heroTitle: 'App Store README Stats',
    heroLead:
      '프로필 헤더·GitHub Stats·기술 스택·웹 OG 카드·모바일 스토어까지 애플 감성 GitHub README 키트를 한 번에 만드세요.',
    heroCaption:
      'GitHub Actions만으로 동작하는 100% 무서버 구조입니다. 서버 503 중단, .p8 키, Play Console 인증이 필요 없습니다.',
    ctaConfigure: '설정하기',
    ctaGitHub: 'GitHub',
    jumpToSetup: '적용 코드 보러 가기 ↓',
    configTitle: '카드 설정',
    configSubtitle:
      '원하는 Apple Bento 모듈만 켜면 실시간 미리보기와 워크플로·README 적용 코드가 즉시 생성됩니다.',
    urlsLabel: 'App Store & Google Play URL 또는 ID',
    urlsDesc:
      'App Store 개발자/앱 링크와 Google Play 개발자/앱 링크(또는 패키지명)를 한 곳에 섞어 넣어도 자동 인식됩니다.',
    urlsHowToTitle: '지원하는 링크 및 ID:',
    urlsHowToApp: 'App Store 앱/개발자 → .../id6473753684 또는 .../developer/.../id123456',
    urlsHowToDev: 'Google Play 앱 → play.google.com/store/apps/details?id=com.anthropic.claude',
    urlsHowToPlay:
      'Google Play 개발자 → .../store/apps/dev?id=5700313618786177705 또는 .../developer?id=개발자명',
    fetchingLive: 'App Store 실시간 데이터 불러오는 중…',
    liveLoaded: count => `App Store 실시간 조회 완료 (${count}개 앱)`,
    playDetected: parts => `Google Play 감지됨: ${parts.join(' · ')}`,
    playCorsNotice:
      '무서버 미리보기 안내: play.google.com은 브라우저 CORS를 차단하므로, 실제 Google Play 수치는 GitHub Action 첫 실행(~15초) 시 자동 수집됩니다.',
    ignoredLabel: '인식되지 않은 입력:',
    usernameLabel: 'GitHub 아이디',
    usernamePlaceholder: 'GitHub 아이디 입력',
    usernameHint: '본인 Public 프로필 레포의 정확한 아이디 (예: octocat/octocat → octocat)',
    usernameTargetPrefix: '대상 프로필 레포:',
    invalidUsernameWarning:
      '올바르지 않은 GitHub 아이디입니다 — 공백 없이 정확한 아이디를 입력해 주세요.',
    advancedBranchToggle: '고급 설정: SVG 저장 브랜치',
    branchLabel: 'SVG 저장 전용 브랜치',
    branchHint:
      'GitHub Actions가 생성한 SVG만 저장하기 위해 자동 생성하는 브랜치입니다(main 유지). 기본값 유지를 권장합니다.',
    storefrontsLabel: 'App Store 조회 국가',
    storefrontsLimit: count => `${count} / 5 선택`,
    playRegionLabel: 'Google Play 국가 (gl)',
    playRegionHint: 'Google Play 수치는 글로벌 기준이므로 단일 국가만 조회합니다.',
    playLangLabel: '표시 언어 (hl)',
    showDownloadsTitle: 'Google Play 다운로드 수 표시 (선택)',
    showDownloadsDesc:
      'App Store 카드와 100% 대칭을 위해 기본값은 Off입니다. On으로 켜면 Play 다운로드 수(예: 50M+)를 표시합니다.',
    cardModeLabel: '양대 마켓 카드 생성 모드',
    cardModeSeparate: '분리 생성 (2장)',
    cardModeUnified: '통합 카드 (1장)',
    cardModeBoth: '모두 생성 (3장)',
    cardModeHint:
      '통합 모드는 동일 앱을 자동 중복 제거하여 App Store · Google Play 통합 카드(mobile-{theme}.svg) 1장으로 합칩니다.',
    pairAppsLabel: '수동 앱 매핑 (선택)',
    pairAppsPlaceholder: '6473753684=com.anthropic.claude',
    pairAppsHint: '양대 마켓의 앱 이름이 완전히 다를 때만 쉼표로 구분해 수동 연결할 수 있습니다.',
    invalidPairAppsWarning:
      'AppStore숫자ID=패키지명 형식으로 쉼표 구분 입력해 주세요 (예: 6473753684=com.anthropic.claude).',
    customTitleLabel: '커스텀 타이틀',
    customTitlePlaceholder: '표시할 이름',
    optionalTag: '(선택)',
    excludeLabel: '제외할 앱 ID',
    excludePlaceholder: '123456789, com.example.app',
    appearanceTitle: '카드 테마',
    previewSurfaceLabel: '미리보기 배경',
    surfaceLight: 'GitHub 라이트',
    surfaceDark: 'GitHub 다크',
    coldStartTitle: '초기 앱 미리보기 (리뷰 3개 미만)',
    coldStartDesc: '리뷰가 3개 미만일 때 별점 대신 버전과 출시 연도로 표시되는 화면을 확인합니다.',
    hideFieldsLabel: '숨길 항목',
    installTitle: '적용 방법',
    installSubtitle:
      'Public 프로필 레포(아이디/아이디)에 워크플로 파일을 추가하고 1회 실행한 뒤 README에 붙여넣으세요.',
    usernameReminder: '위에서 본인 GitHub 아이디를 입력하면 바로가기 링크가 활성화됩니다.',
    step1Title: '1. .github/workflows/appstore-stats.yml 파일 만들기',
    step1Desc:
      '"GitHub에서 파일 바로 만들기 ↗"를 누르면 파일 경로와 YAML 내용이 자동으로 채워져 열립니다. 그대로 커밋하거나 수동으로 .github/workflows/*.yml 파일을 저장하면 자동 실행됩니다.',
    step1Link: 'GitHub에서 파일 바로 만들기 ↗',
    copyYaml: 'YAML 복사',
    step2Title: '2. 약 15초 대기 (커밋 즉시 자동 실행)',
    step2Desc:
      '1단계 파일을 커밋하면 워크플로가 자동으로 실행되어 SVG 저장 브랜치를 생성합니다. 수동 갱신은 Actions → Update App Store Stats → "Run workflow"를 누르세요 (YAML 수정 후 이전 기록의 "Re-run all jobs"를 누르면 과거 커밋 기준으로 다시 실행됩니다).',
    step2Note:
      '만약 403 권한 오류가 나면 레포 Settings → Actions → General → Workflow permissions에서 "Read and write permissions"를 켜주세요.',
    step2ActionsLink: 'Actions 탭 바로 열기 ↗',
    step2PermsLink: 'Actions 권한 설정 확인 ↗',
    step3Title: '3. 프로필 README.md에 카드 붙여넣기',
    step3Desc:
      '기본 1줄 마크다운(appstore-auto.svg / playstore-auto.svg / mobile-auto.svg)은 OS 다크/라이트에 자동 반응합니다. OS와 GitHub 테마를 다르게 쓰신다면 "GitHub 테마 연동 (<picture>)" 탭을 선택하세요.',
    step3Link: 'GitHub에서 README 수정하기 ↗',
    tabPicture: 'GitHub 테마 연동 (<picture>)',
    tabMarkdown: 'Markdown (1줄 자동 전환)',
    tabSideBySide: '2열 나란히 배치',
    cardLinkLabel: '카드 클릭 이동:',
    cardLinkRepo: '프로젝트 레포',
    cardLinkAppStore: '스토어 페이지',
    includeAppLinksLabel: '카드 아래 스토어 앱 버튼 칩 추가',
    appLinkStoreLabel: '앱별 링크 스토어:',
    pictureWorkflowWarning: themes =>
      `안내: <picture> 모드는 1단계 YAML의 themes: '${themes}'가 필요합니다. 이미 워크플로를 실행했다면 1단계 YAML을 수정한 뒤 다시 1회 실행해 주세요.`,
    invalidBranchWarning: '올바르지 않은 브랜치명 — "appstore-stats" 사용.',
    customCountryPlaceholder: 'FR',
    customCountryAria: '2자리 ISO 국가 코드 추가 (예: FR)',
    addCountryBtn: '추가',
    copySnippet: '코드 복사',
    faqTitle: '자주 겪는 문제 빠른 해결',
    faqs: [
      {
        q: 'README에 이미지가 엑박(깨진 아이콘)으로 떠요',
        a: '4가지를 확인해 주세요: ① 이미지 URL의 아이디/아이디 오타 여부(오타 시 404), ② 프로필 레포가 Public인지, ③ 워크플로가 성공해 appstore-stats 브랜치가 생성됐는지, ④ SVG 파일명이 themes: 값과 일치하는지 확인하세요.',
      },
      {
        q: '한국 스토어에만 출시한 앱이 검색되지 않아요',
        a: 'App Store는 기본값이 미국(US)이므로 위 조회 국가에서 KR을 선택하세요. Google Play는 국가(gl)를 KR로 설정하고 패키지명을 확인해 주세요.',
      },
      {
        q: '앱을 추가·수정했는데 카드가 예전 그대로예요',
        a: '워크플로 커밋 시 자동 실행되거나 Actions 탭에서 "Run workflow"로 새로 실행해야 합니다(이전 기록의 "Re-run all jobs"는 과거 커밋을 재실행합니다). GitHub 이미지 캐시가 남아 있으면 URL 끝에 ?v=2를 붙여 바로 갱신하세요.',
      },
    ],
    footerLeftPrefix: 'MIT 라이선스 · 오픈소스 제작:',
    footerRight:
      'App Store는 Apple Inc.의 서비스 상표이며 Google Play는 Google LLC의 상표입니다. 본 프로젝트는 Apple 및 Google과 제휴되어 있지 않습니다.',
    copiedSuffix: '복사됨',
    copyFailed: '복사에 실패했습니다 — 코드 박스 내용을 직접 복사해 주세요',
    kitModulesTitle: 'Apple Bento README 키트',
    kitModulesDesc:
      '모바일 개발자부터 풀스택·백엔드 개발자까지 — 서버 터질 일 없는 GitHub Stats, 프로필 헤더, 기술 스택, 앱 스토어 카드를 애플 감성으로 자유롭게 조립하세요.',
    kitPresetAllDev: '모든 개발자 기본 세트',
    kitPresetMobileKit: '모바일 풀 깃꾸 세트',
    kitPresetStoreOnly: '스토어 카드만',
    moduleHeader: '프로필 헤더',
    moduleGitHub: 'GitHub Stats',
    moduleStack: '기술 스택',
    moduleStores: 'App Store / Play',
    profileCardTitle: '프로필 헤더 (자기소개)',
    profileCardDesc: '2열 카드(430px × 2) 위에 칼같이 맞는 868×136 애플 에디토리얼 배너입니다.',
    profileNameLabel: '표시 이름',
    profileNamePlaceholder: '홍길동 / Alex Kim',
    profileRoleLabel: '직군 / 한 줄 타이틀',
    profileRolePlaceholder: 'Full-Stack & Mobile Engineer',
    profileBioLabel: '한 줄 소개',
    profileBioPlaceholder: 'iOS 앱과 오픈소스 개발자 도구를 만듭니다.',
    profileStatusLabel: '위치 / 보조 메모',
    profileStatusPlaceholder: 'Seoul, KR',
    profileAvatarLabel: 'GitHub 프로필 사진 스쿼클 표시',
    profileAvatarDesc:
      'GitHub 아바타를 Base64로 안전하게 인라인하여 애플 스쿼클 형태로 표시합니다.',
    githubCardTitle: 'GitHub Stats (무서버)',
    githubCardDesc:
      '503 서버 중단과 공용 API 한도가 없는 GitHub Actions 기반 무서버 GitHub 통계 카드입니다.',
    githubLiveLoading: 'GitHub 프로필 실시간 조회 중…',
    githubLiveLoaded: username => `GitHub 실시간 미리보기 완료 (@${username})`,
    githubLiveFallback:
      '샘플 지표 표시 중 — GitHub 아이디를 입력하면 실제 Stars·Repos·언어가 실시간 반영됩니다 (Commits·PR은 GitHub Actions 실행 시 GraphQL로 자동 수집).',
    githubTitleLabel: '카드 커스텀 타이틀',
    githubTitlePlaceholder: '자동 (GitHub 이름)',
    githubPrivateLabel: '비공개(Private) 기여 수 포함',
    githubPrivateDesc: '워크플로 토큰 권한이 있을 때 비공개 기여 횟수를 함께 집계합니다.',
    githubHideLabel: '숨길 GitHub 항목',
    stackCardTitle: '기술 스택 (리퀴드 글래스)',
    stackCardDesc:
      '쉼표로 나열하거나 "Mobile: Swift, Kotlin | Web: TypeScript, React"로 그룹화하면 인라인 스택 SVG 아이콘 + 글래스 뱃지로 렌더링됩니다.',
    stackInputLabel: '기술 목록',
    stackInputHint: '그룹형 최대 3행 또는 플랫 글래스 뱃지 최대 16개(인라인 SVG 로고 포함).',
    stackTitleLabel: '카드 타이틀',
    stackTitlePlaceholder: 'Tech Stack',
    stackSubtitleLabel: '우측 서브타이틀',
    stackSubtitlePlaceholder: '자동 (개수 표시)',
    stackPresetMobile: '모바일 + 풀스택',
    stackPresetWeb: '프론트 / 풀스택',
    stackPresetBackend: '백엔드 / AI',
    moduleMedia: '사진 / 캐러셀',
    mediaCardTitle: '단독 사진 & 캐러셀 쇼케이스',
    mediaCardDesc:
      '사진 1줄이면 단독 사진 카드(일반 또는 너비 100%), 2~4줄을 넣으면 사진 아래 설명이 함께 전환되는 순수 CSS 캐러셀 카드가 생성됩니다.',
    mediaInputLabel: '슬라이드 (1줄당 1장: 이미지URL_또는_경로 :: 제목 :: 설명)',
    mediaInputHint:
      'https:// PNG/JPG URL 또는 레포 상대경로(예: assets/desk.jpg)를 지원하며 Action이 Base64로 안전하게 인라인합니다.',
    mediaLayoutLabel: '카드 너비',
    mediaLayoutCard: '카드형 (495px)',
    mediaLayoutWide: '전체 너비 (100%)',
    mediaIntervalLabel: '슬라이드 전환 간격(초)',
    mediaPresetSingle: '단독 사진 예시',
    mediaPresetCarousel: '3장 캐러셀 예시',
    mediaInvalidWarning:
      'https:// URL 또는 상대 .png/.jpg 경로 형식으로 입력해 주세요 (예: assets/photo.jpg :: 제목 :: 설명).',
    moduleWeb: '웹 프로젝트 (OG)',
    webCardTitle: '웹 프로젝트 (Apple OG 공유카드)',
    webCardDesc:
      '웹사이트 URL만 1~4줄 넣으면 GitHub Action이 OG 썸네일·파비콘·제목·설명을 자동 추출해 각각 클릭 이동되는 Apple 링크 프리뷰 카드를 만듭니다.',
    webInputLabel: '웹 프로젝트 URL (1줄당 1개: https://사이트 :: 제목(선택) :: 설명(선택))',
    webInputHint:
      'URL마다 개별 카드(web-1, web-2…)가 생성되어 README에서 카드 클릭 시 바로 해당 서비스로 이동합니다.',
    webLayoutLabel: '카드 형태',
    webLayoutCard: '세로형 카드 (495px)',
    webLayoutWide: '가로형 전체 너비 (100%)',
    webPresetDual: '2열 카드 예시',
    webPresetWide: '와이드 가로형 예시',
    webInvalidWarning: '공개 https:// 웹사이트 URL 형식으로 입력해 주세요 (예: https://myapp.dev).',
    emptyKitHint: '위에서 최소 1개 이상의 카드 모듈을 켜면 미리보기와 적용 코드가 생성됩니다.',
  },
}
