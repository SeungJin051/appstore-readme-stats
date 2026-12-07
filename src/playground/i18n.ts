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
  downloadSvg: string
  configTitle: string
  configSubtitle: string
  urlsLabel: string
  urlsDesc: string
  urlsHowToTitle: string
  urlsHowToApp: string
  urlsHowToDev: string
  fetchingLive: string
  liveLoaded: (count: number) => string
  ignoredLabel: string
  usernameLabel: string
  usernameHint: string
  branchLabel: string
  storefrontsLabel: string
  customTitleLabel: string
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
    subNavTitle: 'Developer Card',
    subNavCustomize: 'Customize',
    starCta: 'Star on GitHub',
    heroTitle: 'App Store Stats.',
    heroLead: 'Your shipped iOS portfolio, rendered directly in your GitHub README.',
    heroCaption: 'Zero servers. Zero .p8 keys. Runs cleanly in your own GitHub Actions.',
    ctaConfigure: 'Configure card',
    ctaGitHub: 'View on GitHub',
    downloadSvg: 'Download SVG',
    configTitle: 'Make it yours.',
    configSubtitle:
      'Paste your App Store links to preview live and generate ready-to-paste setup files.',
    urlsLabel: 'App Store URLs or IDs',
    urlsDesc: 'Combine your developer page with individual personal, club, or company apps.',
    urlsHowToTitle: 'Where to find your ID:',
    urlsHowToApp: 'App page URL → numbers after /id (e.g. .../id6473753684)',
    urlsHowToDev: 'Developer page URL → tap developer name → .../developer/.../id123456',
    fetchingLive: 'Fetching live App Store metadata…',
    liveLoaded: count => `Live preview loaded (${count} ${count === 1 ? 'app' : 'apps'})`,
    ignoredLabel: 'Ignored:',
    usernameLabel: 'GitHub Username (exact handle)',
    usernameHint: 'Must match your public profile repo name (e.g. SeungJin051).',
    branchLabel: 'Output Branch',
    storefrontsLabel: 'Storefronts (up to 5)',
    customTitleLabel: 'Custom Title',
    optionalTag: '(optional)',
    excludeLabel: 'Exclude App IDs',
    excludePlaceholder: '123456789, 987654321',
    appearanceTitle: 'Appearance',
    previewSurfaceLabel: 'Preview Surface',
    surfaceLight: 'Light README',
    surfaceDark: 'Dark README',
    coldStartTitle: 'Cold-Start Defense',
    coldStartDesc:
      'Simulate an early app with fewer than 5 reviews to preview engineering metrics.',
    hideFieldsLabel: 'Hide Fields',
    installTitle: 'Three steps. Zero servers.',
    installSubtitle:
      'Add one workflow file to your public profile repository (username/username), run it once, and paste the embed snippet.',
    usernameReminder: 'Enter your exact GitHub Username above to unlock 1-click GitHub links.',
    step1Title: '1. Create .github/workflows/appstore-stats.yml',
    step1Desc:
      'Paste this YAML into your profile repository and commit to main. Typing "/" in GitHub automatically creates folders.',
    step1Link: 'Create file on GitHub ↗',
    copyYaml: 'Copy YAML',
    step2Title: '2. Run the workflow once (required for first card)',
    step2Desc:
      'Open the Actions tab → select "Update App Store Stats" → click "Run workflow". After ~15 seconds, the output branch and SVGs are ready. After that, it auto-updates every day.',
    step2Note:
      'If the job fails with 403 Permission denied, enable "Read and write permissions" under Settings → Actions → General.',
    step2ActionsLink: 'Open Actions tab ↗',
    step2PermsLink: 'Check Actions permissions ↗',
    step3Title: '3. Embed in your profile README.md',
    step3Desc:
      'Default 1-line Markdown uses appstore-auto.svg (adapts automatically to OS dark/light mode). Switch to "GitHub Theme Sync" if your GitHub theme differs from your OS.',
    step3Link: 'Edit README.md on GitHub ↗',
    tabPicture: 'GitHub Theme Sync (<picture>)',
    tabMarkdown: 'Markdown (1-Line Auto)',
    tabSideBySide: '2-Column Side-by-Side',
    cardLinkLabel: 'Card click link:',
    cardLinkRepo: 'Project Repo',
    cardLinkAppStore: 'App Store',
    includeAppLinksLabel: 'Add App Store links under card',
    copySnippet: 'Copy Snippet',
    faqTitle: 'Quick troubleshooting',
    faqs: [
      {
        q: 'Image shows a broken icon in README',
        a: 'Verify 3 things: (1) Your profile repository (username/username) is Public, (2) you ran "Run workflow" at least once in Step 2, and (3) the username in the URL matches your exact GitHub handle.',
      },
      {
        q: 'My regional app (e.g. Korea-only) is not found',
        a: 'Apple defaults to the US storefront. Select "KR" (or your store country) in Storefronts above so it appears in countries.',
      },
      {
        q: 'Just released an update — how do I refresh now?',
        a: 'Click "Run workflow" in your Actions tab (~15s). If GitHub Camo still caches the old image, append ?v=2 to the SVG URL.',
      },
    ],
    footerLeftPrefix: 'MIT License · Open source by',
    footerRight:
      'App Store is a service mark of Apple Inc. Metadata via Apple public iTunes Lookup API.',
    copiedSuffix: 'copied',
    copyFailed: 'Copy failed — please copy manually',
  },
  ko: {
    navConfigure: '설정하기',
    navSetup: '적용 가이드',
    navThemes: '테마 추가',
    subNavTitle: 'Developer Card',
    subNavCustomize: '커스터마이즈',
    starCta: 'Star on GitHub',
    heroTitle: 'App Store Stats.',
    heroLead: '비공개 레포에 숨어 있던 나의 App Store 출시 앱을 GitHub 프로필에 담아보세요.',
    heroCaption: '외부 서버 없음 · 민감한 .p8 키 불필요 · 내 GitHub Actions에서 영구 무료 실행.',
    ctaConfigure: '카드 만들기',
    ctaGitHub: 'GitHub 보기',
    downloadSvg: 'SVG 다운로드',
    configTitle: '내 포트폴리오 설정하기',
    configSubtitle:
      'App Store 링크를 붙여넣으면 실시간 미리보기와 바로 쓸 수 있는 설정 코드가 완성됩니다.',
    urlsLabel: 'App Store URL 또는 앱 ID',
    urlsDesc: '개발자 페이지 URL과 개인·동아리·회사 앱 URL을 여러 줄로 자유롭게 섞어 넣으세요.',
    urlsHowToTitle: 'ID 찾는 방법:',
    urlsHowToApp: '앱 페이지 링크 → /id 뒤 숫자 (예: .../id6473753684) — URL 통째로 붙여넣기 가능',
    urlsHowToDev: '개발자 페이지 링크 → 앱 화면에서 개발자명 클릭 → .../developer/.../id123456',
    fetchingLive: 'App Store 실시간 데이터 불러오는 중…',
    liveLoaded: count => `실시간 조회 완료 (${count}개 앱)`,
    ignoredLabel: '인식되지 않은 입력:',
    usernameLabel: 'GitHub 아이디 (정확한 핸들)',
    usernameHint: '본인 프로필 레포 이름과 정확히 같아야 합니다 (예: SeungJin051).',
    branchLabel: '출력 브랜치명',
    storefrontsLabel: '조회 국가 스토어 (최대 5개국)',
    customTitleLabel: '커스텀 타이틀',
    optionalTag: '(선택)',
    excludeLabel: '제외할 앱 ID (구작/테스트 숨김)',
    excludePlaceholder: '123456789, 987654321',
    appearanceTitle: '카드 테마',
    previewSurfaceLabel: '미리보기 배경',
    surfaceLight: 'GitHub 라이트',
    surfaceDark: 'GitHub 다크',
    coldStartTitle: '초기 앱 보호 미리보기',
    coldStartDesc:
      '리뷰가 5개 미만일 때 별점 대신 버전·출시연도 지표로 자동 전환되는 화면을 확인합니다.',
    hideFieldsLabel: '숨길 항목',
    installTitle: '3단계로 끝. 서버 비용 0원.',
    installSubtitle:
      '본인의 Public 프로필 레포(아이디/아이디)에 워크플로 파일 1개만 추가하고 1번 실행하면 끝입니다.',
    usernameReminder: '위에서 본인 GitHub 아이디를 입력하면 바로가기 링크가 활성화됩니다.',
    step1Title: '1. .github/workflows/appstore-stats.yml 파일 만들기',
    step1Desc:
      '프로필 레포에서 Add file → Create new file을 누르고 파일명에 경로를 그대로 입력한 뒤 아래 YAML을 붙여넣고 커밋하세요.',
    step1Link: 'GitHub에서 파일 바로 만들기 ↗',
    copyYaml: 'YAML 복사',
    step2Title: '2. Actions 탭에서 최초 1회 수동 실행하기 (필수!)',
    step2Desc:
      '프로필 레포의 Actions 탭 → "Update App Store Stats" 선택 → "Run workflow"를 1번 클릭하세요. 약 15초 뒤 appstore-stats 브랜치와 SVG가 생성되며, 이후에는 매일 자동 갱신됩니다.',
    step2Note:
      '만약 403 권한 오류가 나면 레포 Settings → Actions → General → Workflow permissions에서 "Read and write permissions"를 켜주세요.',
    step2ActionsLink: 'Actions 탭 바로 열기 ↗',
    step2PermsLink: 'Actions 권한 설정 확인 ↗',
    step3Title: '3. 프로필 README.md에 카드 붙여넣기',
    step3Desc:
      '기본 1줄 마크다운(appstore-auto.svg)은 OS 다크/라이트에 자동 반응합니다. OS와 GitHub 테마를 다르게 쓰신다면 "GitHub 테마 연동 (<picture>)" 탭을 선택하세요.',
    step3Link: 'GitHub에서 README 수정하기 ↗',
    tabPicture: 'GitHub 테마 연동 (<picture>)',
    tabMarkdown: 'Markdown (1줄 자동 전환)',
    tabSideBySide: '2열 나란히 배치',
    cardLinkLabel: '카드 클릭 이동:',
    cardLinkRepo: '프로젝트 레포',
    cardLinkAppStore: 'App Store',
    includeAppLinksLabel: '카드 아래 앱스토어 링크 줄 추가',
    copySnippet: '코드 복사',
    faqTitle: '자주 겪는 문제 빠른 해결',
    faqs: [
      {
        q: 'README에 이미지가 엑박(깨진 아이콘)으로 떠요',
        a: '3가지를 확인해 주세요: ① 프로필 레포(아이디/아이디)가 Public인지(Private면 이미지 차단), ② 2단계에서 Run workflow를 1번 실행했는지, ③ URL 속 아이디에 오타가 없는지 확인하세요.',
      },
      {
        q: '한국 앱스토어에만 출시한 앱이 검색되지 않아요',
        a: 'Apple API는 기본값이 미국(US)입니다. 위 조회 국가 스토어에서 반드시 KR을 선택해 주세요.',
      },
      {
        q: '방금 앱을 업데이트했는데 카드가 아직 옛날 버전이에요',
        a: 'Actions 탭에서 Run workflow를 누르면 ~15초 만에 갱신됩니다. GitHub 이미지 캐시가 남아 있으면 이미지 URL 끝에 ?v=2를 붙여 바로 새로고침할 수 있습니다.',
      },
    ],
    footerLeftPrefix: 'MIT 라이선스 · 오픈소스 제작:',
    footerRight:
      'App Store는 Apple Inc.의 서비스 상표입니다. 공개 iTunes Lookup API만 사용하며 개인 키를 요구하지 않습니다.',
    copiedSuffix: '복사됨',
    copyFailed: '복사에 실패했습니다 — 코드 박스 내용을 직접 복사해 주세요',
  },
}
