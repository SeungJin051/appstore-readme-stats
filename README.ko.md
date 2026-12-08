<div align="center">
  <img src="./assets/logo.svg" width="72" alt="App Store Readme Stats" />
  <h1>App Store Readme Stats</h1>
  <p>GitHub Actions로 Apple App Store 포트폴리오 카드를 README에 표시합니다.</p>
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
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-spotlight-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-spotlight-light.svg" /><img width="430" alt="Claude by Anthropic App Store 카드" src="./assets/demo-spotlight-light.svg" /></picture></a>
</p>

<p align="center">
  <sub><a href="https://apps.apple.com/us/developer/id281956209">Google</a> (<code>artist_id: 281956209</code>) · <a href="https://apps.apple.com/us/app/id6473753684">Claude by Anthropic</a> (<code>apps: 6473753684</code>)</sub>
</p>

Apple 공개 iTunes Lookup API만 사용하며, 본인 레포의 GitHub Actions가 `495×195` SVG 카드를 전용 브랜치(`appstore-stats`)에 자동 커밋합니다. 외부 서버나 `.p8` 키가 필요 없습니다.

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
          # artist_id, apps 중 하나 또는 둘 다 사용 가능
          artist_id: '281956209'
          countries: 'kr,us'
          themes: 'auto'
```

ID 확인 방법:

- **개발자 ID (`artist_id`)**: 개발자 페이지 링크의 `/id` 뒤 숫자 (`apps.apple.com/us/developer/google/id`**`281956209`**)
- **앱 ID (`apps`)**: App Store 앱 링크의 `/id` 뒤 숫자 (`apps.apple.com/us/app/claude/id`**`6473753684`**)

### 2. 약 15초 대기 (커밋 시 자동 실행)

워크플로 파일을 커밋하면 자동으로 첫 실행이 시작됩니다(수동 실행은 **Actions → Update App Store Stats → Run workflow**). 약 15초 뒤 `appstore-stats` 브랜치에 `appstore-auto.svg`가 생성됩니다(`main` 브랜치는 건드리지 않습니다).

### 3. README에 붙여넣기

`YOUR_USERNAME`을 본인 GitHub 아이디로 바꿔서 넣습니다:

```markdown
[![App Store Stats](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

원하면 카드 바로 아래에 다크/라이트 자동 반응 `<kbd>` App Store 버튼 칩을 덧붙이거나, 카드 클릭 링크 자체를 `apps.apple.com/kr/developer/id...` / `app/id...`로 연결할 수 있습니다:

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

| 입력                | 기본값                               | 설명                                                                     |
| :------------------ | :----------------------------------- | :----------------------------------------------------------------------- |
| `artist_id`         | `''`                                 | 개발자 ID로 출시 앱 전체 수집 (`artist_id` 또는 `apps` 중 1개 필수)      |
| `apps`              | `''`                                 | 콤마 구분 앱 ID (최대 15개), `artist_id`와 병행 시 중복 제거 후 합산     |
| `exclude_apps`      | `''`                                 | `artist_id` 결과에서 제외할 앱 ID 목록 (최대 50개)                       |
| `countries`         | `us`                                 | 최대 5개 ISO-2 국가 코드 (예: `kr,us,jp`). 첫 국가명 우선, 평점 가중합산 |
| `themes`            | `auto`                               | 생성할 테마 목록 (`appstore-{theme}.svg`)                                |
| `title`             | 자동                                 | 카드 상단 타이틀 지정                                                    |
| `hide`              | `''`                                 | 숨길 지표: `ratings`, `reviews`, `genre`, `since`                        |
| `target_branch`     | `appstore-stats`                     | SVG를 커밋할 전용 브랜치 (기존 타 파일 유지, `''`이면 푸시 생략)         |
| `output_dir`        | `dist/appstore-stats`                | 워크스페이스 내 로컬 SVG 출력 경로                                       |
| `commit_message`    | `chore: update App Store stats card` | `target_branch` 커밋 메시지                                              |
| `token`             | `${{ github.token }}`                | `contents: write` 권한 토큰                                              |
| `fallback_on_error` | `false`                              | `true`면 조회 실패 시 잡 실패 대신 상태 SVG 생성                         |

후속 스텝에서 사용할 수 있는 출력(Outputs): `files`(생성된 SVG 경로 목록, 줄바꿈 구분) 및 `app_count`(중복 제거 후 집계된 총 앱 수).

<details>
<summary>워크플로 예시 더 보기</summary>

**개인 계정 + 회사/동아리 앱 합산 + 구작 제외:**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '1668000336'
    apps: '6473753684'
    exclude_apps: '999888777'
    countries: 'kr,us'
    title: 'Your Name'
```

**다국가 평점 합산 (최대 5개국):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '281956209'
    countries: 'kr,us,jp,gb,de'
```

</details>

## 데모 및 테마

앱 개수에 따라 레이아웃이 자동 전환됩니다: **1개**는 단일 제품 시트, **2개**는 2열 분할, **3개 이상**은 아이콘 Dock(최대 6개 + `+N`)으로 표시됩니다. 리뷰가 3개 미만인 초기 앱은 `0.0 ★` 대신 `Shipping Since`와 `Latest v{버전}`을 보여줍니다.

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-two-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-two-light.svg" /><img width="430" alt="Perplexity AI 2열 분할 카드" src="./assets/demo-two-light.svg" /></picture></a>
  <br />
  <sub>2열 분할 레이아웃 (<code>artist_id: 1668000336</code>): <a href="https://apps.apple.com/us/app/id1668000334">Perplexity</a> · <a href="https://apps.apple.com/us/app/id6748622471">Comet</a></sub>
</p>

기본값 `themes: 'auto'`는 SVG 1장으로 `apple-light` ↔ `github-dark`를 자동 전환하며, `transparent`는 배경 채움 없이 OS 라이트/다크 모드에 맞춰 텍스트 색상을 전환합니다. 기본 제공 테마:

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-spotlight-light.svg" alt="apple-light 테마" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-theme-apple-dark.svg" alt="apple-dark 테마" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-spotlight-dark.svg" alt="github-dark 테마" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-theme-transparent-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-theme-transparent.svg" /><img width="430" src="./assets/demo-theme-transparent.svg" alt="transparent 테마" /></picture></a>
</p>

<p align="center">
  <sub><code>apple-light</code> · <code>apple-dark</code> · <code>github-dark</code> · <code>transparent</code></sub>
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
<summary>팁: 다른 495×195 카드와 2열 배치하기</summary>

<!-- prettier-ignore -->
```html
<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img width="430" alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg" /></a>
  <!-- 여기에 width="430" 속성의 두 번째 495x195 카드 배치 -->
</p>
```

</details>

## 문제 해결 및 FAQ

- **왜 다운로드 수는 표시되지 않나요?**: Apple 공개 iTunes Lookup API는 다운로드/설치 수를 제공하지 않으며, 이를 조회하려면 비공개 App Store Connect API `.p8` 키가 필요합니다. `appstore-readme-stats` v1은 키 설정 없이 누구나 안전하게 쓸 수 있도록 공개 API만 사용합니다.
- **이미지 엑박**: URL 속 `아이디/아이디` 오타가 없는지(오타 시 404), 워크플로가 1회 성공해 `appstore-stats` 브랜치가 생겼는지, 프로필 레포가 **Public**인지, 파일명이 `themes:` 값과 같은지 확인하세요.
- **`403 Permission denied`**: `Settings → Actions → General → Workflow permissions`에서 **Read and write permissions**를 켜세요.
- **앱을 못 찾음**: 기본 조회 국가는 `us`입니다. 한국 앱은 `countries: 'kr,us'`처럼 국가 코드를 포함하세요.
- **예전 데이터 유지 / 캐시 / 크론 중지**: 워크플로 YAML을 수정한 뒤에는 커밋으로 자동 실행하거나 Actions 탭에서 **Run workflow**로 새로 실행하세요(이전 기록의 **Re-run all jobs**는 과거 커밋으로 다시 실행됩니다). 이전 이미지가 캐시되면 URL 끝에 `?v=2`를 붙이세요. 60일간 활동이 없으면 GitHub가 `cron`을 중지하며 **Actions** 탭에서 다시 켤 수 있습니다.

## 개발

```bash
pnpm install
pnpm dev       # 웹 빌더 실행
pnpm test      # 테스트 실행
pnpm generate --artist-id=281956209 --countries=us --themes=auto
```

---

<sub>[MIT License](LICENSE) · Apple 및 App Store는 미국 및 기타 국가에 등록된 Apple Inc.의 상표입니다. 이 프로젝트는 Apple Inc.와 제휴하거나 공식 보증을 받지 않았습니다.</sub>
