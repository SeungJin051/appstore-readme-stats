<div align="center">
  <img src="./assets/logo.svg" width="72" alt="App Store Readme Stats" />
  <h1>App Store Readme Stats</h1>
  <p>GitHub Actions로 Apple App Store 포트폴리오 카드를 README에 표시합니다.</p>
</div>

<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats/actions/workflows/ci.yml">
    <img alt="CI" src="https://github.com/SeungJin051/appstore-readme-stats/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="LICENSE">
    <img alt="License" src="https://img.shields.io/github/license/SeungJin051/appstore-readme-stats?color=0066cc" />
  </a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues">
    <img alt="Issues" src="https://img.shields.io/github/issues/SeungJin051/appstore-readme-stats?color=0066cc" />
  </a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats/pulls">
    <img alt="Pull Requests" src="https://img.shields.io/github/issues-pr/SeungJin051/appstore-readme-stats?color=0066cc" />
  </a>
</p>

<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/">웹 빌더</a>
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

<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/demo-dock-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/demo-dock-light.svg" />
      <img width="48%" alt="포트폴리오 Dock 카드 데모" src="./assets/demo-dock-light.svg" />
    </picture>
  </a>
  &nbsp;
  <a href="https://apps.apple.com/us/app/id6473753684">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/demo-spotlight-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/demo-spotlight-light.svg" />
      <img width="48%" alt="Claude by Anthropic App Store 카드 데모" src="./assets/demo-spotlight-light.svg" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://apps.apple.com/us/app/id6473753684">Claude</a> ·
  <a href="https://apps.apple.com/us/app/id6448311069">ChatGPT</a> ·
  <a href="https://apps.apple.com/us/app/id333903271">X</a> ·
  <a href="https://apps.apple.com/us/app/id1668000334">Perplexity</a> ·
  <a href="https://apps.apple.com/us/app/id1232780281">Notion</a> ·
  <a href="https://apps.apple.com/us/app/id324684580">Spotify</a> ·
  <a href="https://apps.apple.com/us/app/id1477376905">GitHub</a> ·
  <a href="https://apps.apple.com/us/app/id1152747299">Figma</a>
</p>

Apple 공개 iTunes Lookup API만 사용하며, 본인 레포의 GitHub Actions가 `495×195` SVG 카드를 전용 브랜치(`appstore-stats`)에 자동 커밋합니다. 외부 서버나 `.p8` 키가 필요 없습니다.

## 사용법

> [!TIP]
> 실시간 프리뷰, App Store 링크 줄 자동 생성, 원클릭 설정 링크가 필요하다면 [웹 빌더](https://seungjin051.github.io/appstore-readme-stats/)를 이용하세요.

### 1. 워크플로 추가

**Public** 프로필 레포(`<YOUR_USERNAME>/<YOUR_USERNAME>`)에 `.github/workflows/appstore-stats.yml` 파일을 만듭니다:

```yaml
name: Update App Store Stats

on:
  schedule:
    - cron: '0 0 * * *'
  workflow_dispatch:

permissions:
  contents: write

jobs:
  update-card:
    runs-on: ubuntu-latest
    steps:
      - uses: SeungJin051/appstore-readme-stats@main
        with:
          # apps, artist_id 중 하나 또는 둘 다 사용 가능
          apps: '6473753684,6448311069,333903271'
          countries: 'kr,us'
          themes: 'auto'
```

ID 확인 방법:

- **앱 ID (`apps`)**: App Store 앱 링크의 `/id` 뒤 숫자 (`apps.apple.com/us/app/claude/id`**`6473753684`**)
- **개발자 ID (`artist_id`)**: 개발자 페이지 링크의 `/id` 뒤 숫자 (`apps.apple.com/kr/developer/.../id`**`362057950`**)

### 2. 최초 1회 실행

**Actions → Update App Store Stats → Run workflow**를 누릅니다. 약 15초 뒤 `appstore-stats` 브랜치에 `appstore-auto.svg`가 생성됩니다(`main` 브랜치는 건드리지 않습니다).

### 3. README에 붙여넣기

`YOUR_USERNAME`을 본인 GitHub 아이디로 바꿔서 넣습니다:

```markdown
[![App Store Stats](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

원하면 카드 아래에 App Store 바로가기 링크를 덧붙이거나, 카드 클릭 링크 자체를 `https://apps.apple.com/kr/app/id...` 또는 개발자 페이지로 연결할 수 있습니다:

```markdown
[![App Store Stats](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg)](https://github.com/SeungJin051/appstore-readme-stats)

[Claude](https://apps.apple.com/us/app/id6473753684) · [ChatGPT](https://apps.apple.com/us/app/id6448311069) · [X](https://apps.apple.com/us/app/id333903271)
```

## 옵션

| 입력                | 기본값                               | 설명                                                                     |
| :------------------ | :----------------------------------- | :----------------------------------------------------------------------- |
| `artist_id`         | `''`                                 | 개발자 ID로 출시 앱 전체 수집 (`artist_id` 또는 `apps` 중 1개 필수)      |
| `apps`              | `''`                                 | 콤마 구분 앱 ID (최대 15개), `artist_id`와 병행 시 중복 제거 후 합산     |
| `exclude_apps`      | `''`                                 | `artist_id` 결과에서 제외할 앱 ID 목록                                   |
| `countries`         | `us`                                 | 최대 5개 ISO-2 국가 코드 (예: `kr,us,jp`). 첫 국가명 우선, 평점 가중합산 |
| `themes`            | `auto`                               | 생성할 테마 목록 (`appstore-{theme}.svg`)                                |
| `title`             | 자동                                 | 카드 상단 타이틀 지정                                                    |
| `hide`              | `''`                                 | 숨길 지표: `ratings`, `reviews`, `genre`, `since`                        |
| `target_branch`     | `appstore-stats`                     | SVG를 커밋할 전용 브랜치 (기존 타 파일 유지, `''`이면 푸시 생략)         |
| `output_dir`        | `dist/appstore-stats`                | 로컬 SVG 출력 경로                                                       |
| `commit_message`    | `chore: update App Store stats card` | `target_branch` 커밋 메시지                                              |
| `token`             | `${{ github.token }}`                | `contents: write` 권한 토큰                                              |
| `fallback_on_error` | `false`                              | `true`면 조회 실패 시 잡 실패 대신 상태 SVG 생성                         |

<details>
<summary>워크플로 예시 더 보기</summary>

**개인 계정 + 회사/동아리 앱 합산 + 구작 제외:**

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    artist_id: '123456789'
    apps: '6473753684,333903271'
    exclude_apps: '999888777'
    countries: 'kr,us'
    title: 'Your Name'
```

**다국가 평점 합산 (최대 5개국):**

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    artist_id: '123456789'
    countries: 'kr,us,jp,gb,de'
```

</details>

## 데모 및 테마

앱 개수에 따라 레이아웃이 자동 전환됩니다: **1개**는 단일 제품 시트, **2개**는 2열 분할, **3개 이상**은 아이콘 Dock(최대 6개 + `+N`)으로 표시됩니다. 리뷰가 5개 미만인 초기 앱은 `0.0 ★` 대신 `Shipping Since`와 `Latest v{버전}`을 보여줍니다.

<p align="center">
  <a href="https://apps.apple.com/us/app/id6448311069">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/demo-two-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/demo-two-light.svg" />
      <img alt="2열 분할 카드 데모 (ChatGPT & X)" src="./assets/demo-two-light.svg" />
    </picture>
  </a>
  <br />
  <sub>2열 분할 레이아웃: <a href="https://apps.apple.com/us/app/id6448311069">ChatGPT</a> · <a href="https://apps.apple.com/us/app/id333903271">X</a></sub>
</p>

기본값 `themes: 'auto'`는 SVG 1장으로 `apple-light` ↔ `github-dark`를 자동 전환합니다. 기본 제공 정적 테마:

|                                                          `apple-light`                                                          |                                                           `apple-dark`                                                            |
| :-----------------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------: |
| <a href="https://apps.apple.com/us/app/id6473753684"><img src="./assets/demo-spotlight-light.svg" alt="apple-light 테마" /></a> |  <a href="https://apps.apple.com/us/app/id6473753684"><img src="./assets/demo-theme-apple-dark.svg" alt="apple-dark 테마" /></a>  |
|                                                        **`github-dark`**                                                        |                                                         **`transparent`**                                                         |
| <a href="https://apps.apple.com/us/app/id6473753684"><img src="./assets/demo-spotlight-dark.svg" alt="github-dark 테마" /></a>  | <a href="https://apps.apple.com/us/app/id6473753684"><img src="./assets/demo-theme-transparent.svg" alt="transparent 테마" /></a> |

새 테마 추가는 [`src/themes/index.ts`](src/themes/index.ts) 하나만 수정하면 됩니다 ([CONTRIBUTING.md](CONTRIBUTING.md) 참고).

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
<summary>팁: 다른 495×195 카드와 2열 배치하기</summary>

<!-- prettier-ignore -->
```html
<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats">
    <img width="49%" valign="top" alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg" />
  </a>
  <!-- 여기에 width="49%" valign="top" 속성의 두 번째 495x195 카드 배치 -->
</p>
```

</details>

## 문제 해결

- **이미지 엑박**: 워크플로를 1회 실행해 `appstore-stats` 브랜치가 생겼는지, 프로필 레포가 **Public**인지, 파일명이 `themes:` 값과 같은지 확인하세요.
- **`403 Permission denied`**: `Settings → Actions → General → Workflow permissions`에서 **Read and write permissions**를 켜세요.
- **앱을 못 찾음**: 기본 조회 국가는 `us`입니다. 한국 앱은 `countries: 'kr,us'`처럼 국가 코드를 포함하세요.
- **캐시 갱신 / 크론 중지**: 이전 이미지가 캐시되면 URL 끝에 `?v=2`를 붙이세요. 60일간 활동이 없으면 GitHub가 `cron`을 중지하며 **Actions** 탭에서 다시 켤 수 있습니다.

## 개발

```bash
pnpm install
pnpm dev       # 웹 빌더 실행
pnpm test      # 테스트 실행
pnpm generate --apps=6473753684 --countries=kr,us --themes=auto
```

[MIT](LICENSE)
