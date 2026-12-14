<div align="center">
  <img src="./assets/logo.svg" width="72" alt="App Store Readme Stats" />
  <h1>App Store Readme Stats</h1>
  <p>GitHub Actions 기반 무서버 애플 감성 README 키트 — App Store·Google Play 카드, GitHub Stats, 리퀴드 글래스 기술 스택, 웹 프로젝트 OG 공유카드, 사진/캐러셀까지.</p>
</div>

<!-- prettier-ignore -->
<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/SeungJin051/appstore-readme-stats/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/SeungJin051/appstore-readme-stats?color=0066cc" /></a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues"><img alt="Issues" src="https://img.shields.io/github/issues/SeungJin051/appstore-readme-stats?color=0066cc" /></a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats/pulls"><img alt="Pull Requests" src="https://img.shields.io/github/issues-pr/SeungJin051/appstore-readme-stats?color=0066cc" /></a>
</p>

<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/">웹 빌더</a>
  ·
  <a href="#apple-bento-readme-키트">벤토 키트</a>
  ·
  <a href="#데모-및-테마">데모</a>
  ·
  <a href="#사용법">사용법</a>
  ·
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues/new?template=bug-report.yml">버그 제보</a>
  ·
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues/new?template=new-theme.yml">테마 요청</a>
  ·
  <a href="README.md">English</a>
</p>

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-dock-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-dock-light.svg" /><img width="430" alt="Google App Store 포트폴리오 카드" src="./assets/demo-dock-light.svg" /></picture></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-unified-spotlight-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-unified-spotlight-light.svg" /><img width="430" alt="Claude 양대 마켓 통합 카드" src="./assets/demo-unified-spotlight-light.svg" /></picture></a>
</p>

<p align="center">
  <sub>포트폴리오 Dock (<code>artist_id: 281956209</code>): <a href="https://apps.apple.com/us/developer/id281956209">Google</a> · 양대 마켓 통합 (<code>card_mode: unified</code>): <a href="https://apps.apple.com/us/app/id6473753684">Claude iOS</a> + <a href="https://play.google.com/store/apps/details?id=com.anthropic.claude">Android</a></sub>
</p>

외부 호스팅 서버 없이 본인 레포의 GitHub Actions에서 100% **무서버**로 동작하며, 정적 SVG 카드(`header`, `github`, `stack`, `web-1..4`, `media`, `appstore`, `playstore`, `mobile`)를 전용 브랜치(`appstore-stats`)에 자동 커밋합니다. 서버 `503` 중단, `.p8` 키, Play Console 인증이 전혀 필요 없습니다.

## Apple Bento README 키트

모바일 개발자뿐 아니라 **모든 개발자**가 애플 톤으로 통일된 프로필 카드를 자유롭게 조립할 수 있습니다:

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-header-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-header-light.svg" /><img width="868" alt="Apple Editorial Profile Header" src="./assets/demo-header-light.svg" /></picture></a>
  <br />
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-github-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-github-light.svg" /><img width="430" alt="Zero-Server GitHub Stats" src="./assets/demo-github-light.svg" /></picture></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-oss-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-oss-light.svg" /><img width="430" alt="Open Source Contributions Card" src="./assets/demo-oss-light.svg" /></picture></a>
  <br />
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-stack-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-stack-light.svg" /><img width="430" alt="Liquid Glass Tech Stack" src="./assets/demo-stack-light.svg" /></picture></a>
  <br />
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-web-wide-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-web-wide-light.svg" /><img width="868" alt="Apple-style Web Project OG Share Card" src="./assets/demo-web-wide-light.svg" /></picture></a>
  <br />
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-media-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-media-light.svg" /><img width="868" alt="Apple-style Photo and CSS Carousel Card" src="./assets/demo-media-light.svg" /></picture></a>
</p>

- **프로필 헤더 (`header-{theme}.svg`, `868×136`)**: 2열 카드(`430px × 2`) 위에 딱 맞는 애플 에디토리얼 배너(선택적 Base64 스쿼클 GitHub 아바타 지원).
- **무서버 GitHub Stats (`github-{theme}.svg`, `495×195`)**: GitHub GraphQL(+ REST 폴백) 기반 통계 카드 — 외부 서버 중단(`503`)이나 공용 API 한도 걱정 없음.
- **오픈소스 기여 (`oss-{theme}.svg`, `495×195`)**: 내 레포를 제외하고 내가 PR을 머지한 외부 오픈소스 프로젝트 TOP 4를 Base64 스쿼클 오너 아바타·스타 수·기여 PR 수와 함께 자동 표시(`oss_contributions: 'true'`).
- **리퀴드 글래스 기술 스택 (`stack-{theme}.svg`, `495×195`)**: 실제 스택 브랜드 컬러 + 인라인 SVG 로고가 들어간 애플 리퀴드 글래스 뱃지(그룹형/플랫형).
- **웹 프로젝트 OG 공유카드 (`web-1..4-{theme}.svg`)**: 웹사이트 URL만 넣으면 `og:image`, 파비콘, 제목, 설명을 자동 수집해 각각 클릭 이동되는 Apple 링크 프리뷰 카드로 생성 — 세로형 `card`(`495×346`) · 가로형 100% `wide`(`868×248`), OG 이미지 없는 사이트는 컴팩트 타일(`868×148` / `495×226`)로 자동 폴백.
- **단독 사진 & 순수 CSS 캐러셀 (`media-{theme}.svg`)**: 1장이면 단독 사진 카드(`card` `495×310` 또는 100% `wide` `868×380`), 2~4장이면 사진 아래 설명이 함께 전환되는 순수 CSS 캐러셀.

## 데모 및 테마

앱 개수에 따라 레이아웃이 자동 전환됩니다: **1개**는 단일 제품 시트(`unified` 모드에서는 양대 마켓 비교 시트), **2개**는 2열 분할, **3개 이상**은 아이콘 Dock(최대 6개 + `+N`)으로 표시됩니다. 리뷰가 3개 미만인 초기 앱은 `0.0 ★` 대신 `Shipping Since`와 `Latest v{버전}`을 보여줍니다.

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-two-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-two-light.svg" /><img width="430" alt="Perplexity AI 2열 분할 카드" src="./assets/demo-two-light.svg" /></picture></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-play-spotlight-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-play-spotlight-light.svg" /><img width="430" alt="Claude Google Play Store 카드" src="./assets/demo-play-spotlight-light.svg" /></picture></a>
  <br />
  <sub>2열 분할 (<code>artist_id: 1668000336</code>): <a href="https://apps.apple.com/us/app/id1668000334">Perplexity</a> · <a href="https://apps.apple.com/us/app/id6748622471">Comet</a> · Google Play 단독 (<code>play_apps: com.anthropic.claude</code>): <a href="https://play.google.com/store/apps/details?id=com.anthropic.claude">Claude</a></sub>
</p>

기본값 `themes: 'auto'`는 SVG 1장으로 `apple-light` ↔ `github-dark`를 자동 전환하며, `transparent`는 배경 채움 없이 OS 라이트/다크 모드에 맞춰 텍스트 색상을 전환합니다. 기본 제공 테마:

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-spotlight-light.svg" alt="apple-light 테마" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-theme-apple-dark.svg" alt="apple-dark 테마" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-spotlight-dark.svg" alt="github-dark 테마" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-theme-play-light.svg" alt="play-light 테마" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-theme-play-dark.svg" alt="play-dark 테마" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-theme-transparent-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-theme-transparent.svg" /><img width="430" src="./assets/demo-theme-transparent.svg" alt="transparent 테마" /></picture></a>
</p>

<p align="center">
  <sub><code>apple-light</code> · <code>apple-dark</code> · <code>github-dark</code> · <code>play-light</code> · <code>play-dark</code> · <code>transparent</code></sub>
</p>

새 테마 추가는 [`src/themes/index.ts`](src/themes/index.ts)에 팔레트를 추가하고 `dist/index.js`를 다시 빌드하면 됩니다([CONTRIBUTING.md](CONTRIBUTING.md) 참고).

<details>
<summary>GitHub 테마 설정에 100% 맞추기 (<code>&lt;picture&gt;</code>)</summary>

OS와 GitHub 테마 설정을 다르게 쓰는 경우 워크플로에 `themes: 'apple-light,github-dark'`를 넣고 아래 코드를 사용하세요:

<!-- prettier-ignore -->
```html
<a href="https://github.com/SeungJin051/appstore-readme-stats">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-github-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg" />
    <img alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg" />
  </picture>
</a>
```

</details>

<details>
<summary>팁: App Store와 Google Play 카드 2열 배치하기 (495×195)</summary>

<!-- prettier-ignore -->
```html
<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img width="430" alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg" /></a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img width="430" alt="Google Play Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/playstore-auto.svg" /></a>
</p>
```

</details>

## 사용법

> [!TIP]
> 미리보기와 설정 코드 생성은 [웹 빌더](https://seungjin051.github.io/appstore-readme-stats/)에서 할 수 있습니다.

### 1. 워크플로 추가

**Public** 프로필 레포(`<YOUR_USERNAME>/<YOUR_USERNAME>`)에 `.github/workflows/appstore-stats.yml` 파일을 만듭니다:

```yaml
name: Update App Store Stats

on:
  push:
    paths:
      - '.github/workflows/*.yml'
      - '.github/workflows/*.yaml'
  schedule:
    - cron: '17 0 * * *'
  workflow_dispatch:

permissions:
  contents: write

jobs:
  update-card:
    runs-on: ubuntu-latest
    steps:
      - uses: SeungJin051/appstore-readme-stats@v1
        with:
          # App Store (artist_id, apps 중 하나 또는 둘 다 사용 가능)
          artist_id: '281956209'
          countries: 'kr,us'
          # Google Play Store (선택: play_developer, play_apps 중 하나 또는 둘 다 사용 가능)
          # play_developer: '5700313618786177705'
          # play_apps: 'com.anthropic.claude'
          # play_country: 'kr'
          # card_mode: 'unified' # 'separate'(기본 2장), 'unified'(통합 1장 mobile-*.svg), 'both'(3장 모두)
          themes: 'auto'
```

ID 확인 방법:

- **App Store 개발자 (`artist_id`)**: 개발자 페이지 링크의 `/id` 뒤 숫자 (`apps.apple.com/us/developer/google/id`**`281956209`**)
- **App Store 앱 (`apps`)**: 앱 링크의 `/id` 뒤 숫자 (`apps.apple.com/us/app/claude/id`**`6473753684`**)
- **Google Play 개발자 (`play_developer`)**: 숫자 `id` (`play.google.com/store/apps/dev?id=`**`5700313618786177705`**) 또는 정확한 개발자명 (`.../developer?id=`**`PerplexityAI`**)
- **Google Play 앱 (`play_apps`)**: `?id=` 뒤 패키지명 (`play.google.com/store/apps/details?id=`**`com.anthropic.claude`**)

### 2. 약 15초 대기 (커밋 시 자동 실행)

워크플로 파일을 커밋하면 자동으로 첫 실행이 시작됩니다(수동 실행은 **Actions → Update App Store Stats → Run workflow**). 약 15초 뒤 `appstore-stats` 브랜치에 `appstore-auto.svg`, `playstore-auto.svg` 및/또는 `mobile-auto.svg`가 생성됩니다(`main` 브랜치는 건드리지 않습니다).

### 3. README에 붙여넣기

`YOUR_USERNAME`을 본인 GitHub 아이디로 바꿔서 넣습니다:

```markdown
[![App Store Stats](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

- **Google Play 단독**: `playstore-auto.svg`를 사용합니다.
- **양대 마켓 통합 카드 (1장)**: `card_mode: 'unified'` 설정 후 `mobile-auto.svg`를 사용합니다 (양 스토어에 동시 출시된 동일 앱을 자동 중복 제거·병합).
- **App Store + Google Play 2열 나란히 배치 (2장)**: 기본 `card_mode: 'separate'` (또는 `'both'`)에서 동일한 `495×195` 완전 대칭 카드 2장을 나란히 넣습니다:

<!-- prettier-ignore -->
```html
<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img width="430" alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg" /></a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img width="430" alt="Google Play Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/playstore-auto.svg" /></a>
</p>
```

원하면 카드 바로 아래에 다크/라이트 자동 반응 `<kbd>` 스토어 버튼 칩을 덧붙이거나, 카드 클릭 링크 자체를 스토어 URL로 연결할 수 있습니다:

<!-- prettier-ignore -->
```html
<p>
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg" /></a>
  <br />
  <a href="https://apps.apple.com/us/app/id1668000334"><kbd>&ensp;Perplexity ↗&ensp;</kbd></a>
  <a href="https://apps.apple.com/us/app/id6748622471"><kbd>&ensp;Comet ↗&ensp;</kbd></a>
</p>
```

## 옵션

| 입력                     | 기본값                               | 설명                                                                                                                              |
| :----------------------- | :----------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| `artist_id`              | `''`                                 | App Store 개발자 ID로 출시 앱 전체 수집                                                                                           |
| `apps`                   | `''`                                 | 콤마 구분 App Store 앱 ID (최대 15개), `artist_id`와 병행 시 중복 제거 후 합산                                                    |
| `exclude_apps`           | `''`                                 | `artist_id` 결과에서 제외할 App Store 앱 ID 목록 (최대 50개)                                                                      |
| `countries`              | `us`                                 | 최대 5개 App Store ISO-2 국가 코드 (예: `kr,us,jp`). 첫 국가 우선, 평점 가중합산                                                  |
| `play_developer`         | `''`                                 | Google Play 개발자 숫자 ID (`dev?id=`) 또는 정확한 개발자명 (`developer?id=`)                                                     |
| `play_apps`              | `''`                                 | 콤마 구분 Google Play 패키지명 (예: `com.anthropic.claude`, 최대 15개)                                                            |
| `play_exclude_apps`      | `''`                                 | `play_developer` 결과에서 제외할 Google Play 패키지명 목록 (최대 50개)                                                            |
| `play_country`           | `us`                                 | 단일 Google Play 국가 코드 `gl` (Play 지표는 글로벌 기준이므로 다국가 합산 안함)                                                  |
| `play_lang`              | `en`                                 | Google Play 표시 언어 코드 `hl` (예: `en`, `ko`, `ja`)                                                                            |
| `show_downloads`         | `false`                              | Google Play 단독 카드에 다운로드 수(`50M+`) 표시 여부 (`false` = App Store 완전 대칭)                                             |
| `card_mode`              | `separate`                           | 양대 마켓 생성 모드: `separate`(분리 2장), `unified`(통합 1장 `mobile-*.svg`), `both`(3장)                                        |
| `pair_apps`              | `''`                                 | `unified` 모드 수동 매핑 (앱명이 완전히 다를 때, 예: `6473753684=com.anthropic.claude`)                                           |
| `profile_name`           | `''`                                 | 프로필 헤더(`header-{theme}.svg`, `868×136`) 표시 이름                                                                            |
| `profile_role`           | `''`                                 | 프로필 헤더 상단 직군 / 한 줄 타이틀                                                                                              |
| `profile_bio`            | `''`                                 | 프로필 헤더 하단 한 줄 자기소개                                                                                                   |
| `profile_status`         | `''`                                 | 프로필 헤더 우측 보조 메모 / 위치 (예: `Seoul, KR`)                                                                               |
| `profile_avatar`         | `false`                              | `true`면 GitHub 프로필 사진을 Base64 스쿼클로 인라인 표시                                                                         |
| `github_username`        | `''`                                 | 무서버 GitHub Stats 카드(`github-{theme}.svg`, `495×195`) 대상 GitHub 아이디                                                      |
| `github_include_private` | `false`                              | 워크플로 토큰 권한이 있을 때 비공개 기여 수 포함                                                                                  |
| `github_title`           | 자동                                 | GitHub Stats 카드 커스텀 타이틀                                                                                                   |
| `github_hide`            | `''`                                 | 숨길 GitHub 지표: `stars`, `commits`, `prs`, `issues`, `repos`, `languages`                                                       |
| `tech_stack`             | `''`                                 | 콤마 구분 또는 그룹형(`Mobile: Swift, Kotlin \| Web: React`) 기술 스택 → 리퀴드 글래스 뱃지(`stack-{theme}.svg`)                  |
| `stack_title`            | `Tech Stack`                         | 기술 스택 카드 커스텀 타이틀                                                                                                      |
| `stack_subtitle`         | 자동                                 | 기술 스택 카드 우측 서브타이틀                                                                                                    |
| `web_projects`           | `''`                                 | 웹 프로젝트 URL 1~4줄(`\|` 구분 가능) → 개별 클릭되는 Apple OG 카드(`web-1..4-{theme}.svg`), `url :: 제목 :: 설명 :: 이미지` 지원 |
| `web_layout`             | `card`                               | 웹 프로젝트 OG 레이아웃: `card`(`495×346` 세로형 2열) 또는 `wide`(`868×248` 가로형 100%, OG 없으면 컴팩트 자동 폴백)              |
| `media_items`            | `''`                                 | 사진/캐러셀 1~4줄(`url_또는_경로 :: 제목 :: 설명`) → 1장은 단독 사진, 2~4장은 순수 CSS 캐러셀(`media-{theme}.svg`)                |
| `media_title`            | `''`                                 | 사진/캐러셀 카드 접근성 타이틀                                                                                                    |
| `media_layout`           | `card`                               | 사진/캐러셀 너비: `card`(`495×310`, 2열) 또는 `wide`(`868×380`, 전체 너비 100%)                                                   |
| `media_interval`         | `4`                                  | 2~4장 캐러셀 슬라이드 전환 간격(초, `2`–`15`)                                                                                     |
| `themes`                 | `auto`                               | 생성할 테마 (`auto`, `apple-light`, `apple-dark`, `github-dark`, `play-light`, `play-dark`, `transparent`)                        |
| `title`                  | 자동                                 | 스토어 카드 상단 타이틀 지정                                                                                                      |
| `hide`                   | `''`                                 | 숨길 스토어 지표: `ratings`, `reviews`, `genre`, `since`                                                                          |
| `target_branch`          | `appstore-stats`                     | SVG를 커밋할 전용 브랜치 (기존 타 파일 유지, `''`이면 푸시 생략)                                                                  |
| `output_dir`             | `dist/appstore-stats`                | 워크스페이스 내 로컬 SVG 출력 경로                                                                                                |
| `commit_message`         | `chore: update App Store stats card` | `target_branch` 커밋 메시지                                                                                                       |
| `token`                  | `${{ github.token }}`                | `contents: write` 권한 토큰 (GitHub GraphQL 통계 조회에도 사용)                                                                   |
| `fallback_on_error`      | `false`                              | `true`면 조회 실패 시 잡 실패 대신 상태 SVG 생성                                                                                  |

모듈 입력(`artist_id` / `apps`, `play_developer` / `play_apps`, `github_username`, `profile_name` / `profile_role` / `profile_bio`, `tech_stack`, `web_projects`, `media_items`) 중 최소 1개 이상 넣으면 필요한 카드만 조합해 한 번에 생성합니다.

후속 스텝에서 사용할 수 있는 출력(Outputs): `files`(생성된 SVG 경로 목록, 줄바꿈 구분), `generated_cards`(생성된 카드 모듈 목록, 예: `header,github,stack,web,media,appstore`), `app_count`(총 집계 앱 수 — `unified` 모드에서는 중복 제거된 수), `play_app_count`(Google Play 집계 앱 수), `unified_app_count`(`unified`/`both` 모드에서 중복 제거된 크로스플랫폼 앱 수).

<details>
<summary>워크플로 예시 더 보기</summary>

**올인원 Apple Bento README 키트 (모바일 앱이 없는 웹·풀스택·백엔드 개발자도 바로 사용):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    profile_name: 'Alex Kim'
    profile_role: 'Full-Stack & Mobile Engineer'
    profile_bio: 'Building native iOS apps and zero-server open-source developer tools.'
    profile_status: 'Seoul, KR'
    github_username: 'YOUR_USERNAME'
    tech_stack: 'Mobile: Swift, SwiftUI, Kotlin | Web: TypeScript, React | Cloud: Docker, AWS'
    web_projects: |
      https://canvas.studio
      https://pulse.metrics.dev
    web_layout: 'card'
    themes: 'auto'
```

**양대 마켓 통합 1장 카드 (`mobile-auto.svg`, 동일 앱 자동 중복 제거):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '1668000336'
    countries: 'kr,us'
    play_developer: 'PerplexityAI'
    play_country: 'kr'
    card_mode: 'unified'
    # 선택: 양 스토어의 앱 이름이 완전히 다를 때만 수동 매핑
    # pair_apps: '6473753684=com.anthropic.claude'
    themes: 'auto'
```

**Google Play Store 단독 (다운로드 수 옵셔널 표시 + Play Material 테마):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    play_developer: 'PerplexityAI'
    play_country: 'kr'
    show_downloads: 'true'
    themes: 'play-light,play-dark'
```

**크로스플랫폼 App Store + Google Play 동시 생성 (분리 2장 + 통합 1장 모두 생성):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '1668000336'
    countries: 'kr,us'
    play_developer: 'PerplexityAI'
    play_country: 'kr'
    card_mode: 'both'
    themes: 'auto'
```

**개인 App Store 계정 + 회사/동아리 앱 합산 + 구작 제외:**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '1668000336'
    apps: '6473753684'
    exclude_apps: '999888777'
    countries: 'kr,us'
    title: 'Your Name'
```

</details>

## 문제 해결 및 FAQ

- **통합 카드(`card_mode: 'unified'`)에서 같은 앱이 중복 카운트되지 않나요?**: 3단계 중복 제거 엔진이 동작합니다. ① 수동 `pair_apps`(`6473753684=com.anthropic.claude`) 최우선 매칭, ② 양 스토어에 앱이 각 1개일 때 무조건 1:1 병합, ③ 부제(`:`, `-`, `|`, `by <개발자>`)를 정규화하되 `YouTube` vs `YouTube Kids` 같은 오병합을 방지하는 안전 매칭. 병합된 앱은 리뷰 수 가중 평균 평점과 `iOS · Android` 플랫폼 태그를 함께 표시합니다.
- **왜 다운로드 수가 기본으로 표시되지 않나요?**: Apple 공개 iTunes Lookup API는 다운로드 수를 제공하지 않습니다(비공개 `.p8` 키 필요). App Store·Google Play·통합 카드의 완전한 대칭을 위해 Google Play 다운로드 수 역시 기본값은 비활성(`show_downloads: 'false'`)이며, Google Play 단독 카드에서 원할 경우 `show_downloads: 'true'`로 켤 수 있습니다.
- **웹 빌더에서 Google Play 실시간 수치가 안 뜨는 이유는?**: `play.google.com`이 브라우저 CORS와 JSONP를 차단합니다. 외부 프록시 서버 없이 영구 0원 무서버 구조를 유지하기 위해 웹 빌더에서는 레이아웃 미리보기와 정확한 YAML·README 코드를 생성하며, 실제 수치는 GitHub Actions 실행 시 자동 수집됩니다.
- **이미지 엑박**: URL 속 `아이디/아이디` 오타가 없는지(오타 시 404), 워크플로가 1회 성공해 `appstore-stats` 브랜치가 생겼는지, 프로필 레포가 **Public**인지, 파일명(`appstore-*.svg` / `playstore-*.svg` / `mobile-*.svg`)이 `themes:` 및 `card_mode:` 값과 같은지 확인하세요.
- **`403 Permission denied`**: `Settings → Actions → General → Workflow permissions`에서 **Read and write permissions**를 켜세요.
- **앱을 못 찾음**: App Store 기본 국가는 `us`(한국 앱은 `countries: 'kr,us'`), Google Play 기본 국가는 `play_country: 'us'`입니다. 패키지명 또는 개발자 ID/이름을 확인해 주세요.
- **예전 데이터 유지 / 캐시 / 크론 중지**: 워크플로 YAML을 수정한 뒤에는 커밋으로 자동 실행하거나 Actions 탭에서 **Run workflow**로 새로 실행하세요(이전 기록의 **Re-run all jobs**는 과거 커밋으로 다시 실행됩니다). 이전 이미지가 캐시되면 URL 끝에 `?v=2`를 붙이세요. 60일간 활동이 없으면 GitHub가 `cron`을 중지하며 **Actions** 탭에서 다시 켤 수 있습니다.

## 개발

```bash
pnpm install
pnpm dev       # 웹 빌더 실행
pnpm test      # 테스트 실행
pnpm generate --artist-id=281956209 --countries=us --themes=auto
pnpm generate --apps=6473753684 --play-apps=com.anthropic.claude --card-mode=unified --themes=auto
```

---

<sub>[MIT License](LICENSE) · Apple 및 App Store는 Apple Inc.의 상표이며, Google Play는 Google LLC의 상표입니다. 이 프로젝트는 Apple Inc. 및 Google LLC와 제휴하거나 공식 보증을 받지 않았습니다.</sub>
