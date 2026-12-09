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
    heroLead: 'Generate Apple App Store & Google Play SVG cards for your GitHub README.',
    heroCaption:
      'Runs zero-server inside GitHub Actions. No external backend, no .p8 key, no Play Console credentials.',
    ctaConfigure: 'Configure',
    ctaGitHub: 'GitHub',
    jumpToSetup: 'Get Setup Code ↓',
    configTitle: 'Configure',
    configSubtitle:
      'Paste App Store and/or Google Play links to preview your card and generate workflow & README snippets.',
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
      'Apple App Store 및 Google Play 출시 앱을 GitHub 프로필 README SVG 카드로 생성합니다.',
    heroCaption:
      'GitHub Actions만으로 동작하는 완전 무서버 구조입니다. 외부 서버, .p8 키, Play Console 인증이 필요 없습니다.',
    ctaConfigure: '설정하기',
    ctaGitHub: 'GitHub',
    jumpToSetup: '적용 코드 보러 가기 ↓',
    configTitle: '카드 설정',
    configSubtitle:
      'App Store 또는 Google Play 링크를 붙여넣으면 카드 미리보기와 워크플로·README 코드를 생성합니다.',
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
  },
}
