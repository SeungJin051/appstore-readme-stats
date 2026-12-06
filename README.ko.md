# appstore-readme-stats

**외부 서버·민감한 `.p8` 키·유지비용 없이, GitHub 프로필 README에 나의 Apple App Store 출시 포트폴리오를 영구 무중단으로 시각화하세요.**

[English](README.md) · [한국어](README.ko.md) · [인터랙티브 웹 빌더 (Playground)](https://seungjin051.github.io/appstore-readme-stats/) · [테마 기여 가이드](CONTRIBUTING.md)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/demo-dock-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/demo-dock-light.svg" />
    <img alt="App Store Portfolio Dock 카드 데모" src="./assets/demo-dock-light.svg" />
  </picture>
  &nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/demo-spotlight-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/demo-spotlight-light.svg" />
    <img alt="App Store 단일 앱 카드 데모" src="./assets/demo-spotlight-light.svg" />
  </picture>
</p>

---

## 왜 `appstore-readme-stats`인가요?

상용·인디 iOS 앱은 소스코드 복제 방지와 기업 보안(NDA) 때문에 대부분 **비공개(Private) 저장소**로 운영됩니다. 그 결과 정작 가장 공들여 출시한 프로덕션 앱들이 GitHub 프로필에는 전혀 드러나지 않는 문제가 있습니다.

`appstore-readme-stats`는 **100% 무서버 · 무인증 공개 API GitHub Action**으로 이 문제를 해결합니다.

- **외부 서버 없음 · 영구 0원 · 다운타임 0%:** 제3자 무료 호스팅 서버에 의존하지 않고, 사용자 본인 레포의 GitHub Actions에서 직접 `495×195` SVG 카드를 생성해 전용 브랜치(`appstore-stats`)에 자동 커밋합니다.
- **민감한 키 요구 없음 (100% 공개 API):** Apple의 공개 iTunes Lookup API만 사용하므로 매출·정산 권한이 담긴 `.p8` 프라이빗 키나 Apple 계정 로그인을 절대 요구하지 않습니다.
- **계정 통합 합산 및 제외 (`artist_id` + `apps` + `exclude_apps`):** 개인 개발자 계정, 동아리 계정, 재직 회사 계정에 흩어진 앱들을 하나의 요약 카드로 합산하고, 숨기고 싶은 구작/테스트 앱은 손쉽게 제외할 수 있습니다.
- **한국(`kr`) 포함 다국가 가중 평균 별점:** 최대 5개국 스토어프론트(`kr,us,jp` 등)를 병렬 조회해 국가별로 흩어진 평가 수를 복원하고, 평가 수 가중 평균 별점을 산출합니다.
- **초기 앱 보호 (Smart Cold-Start Defense):** 누적 평가 수가 5개 미만인 초기·주니어 앱에는 `0.0 ★`나 `평가 부족` 문구를 절대 노출하지 않고 `Shipping Since`, `Latest v{version}`, `iOS {min}+`, `Platforms` 등 엔지니어링 지표로 자동 전환합니다.
- **적응형 `495×195` 레이아웃:** 기존 `github-readme-stats` 카드와 2열로 정확히 정렬됩니다.
  - **Mode A — Spotlight (1~2개 앱):** 대형 스쿼클 아이콘 상세 카드 또는 2열 미니 벤토 그리드
  - **Mode B — Portfolio Dock (3개 이상 앱):** 핵심 요약 스탯 + Apple 연속 곡률 스쿼클 아이콘 Dock(최대 6개 + `+N more`)
- **GitHub Camo & Safari 완벽 호환:** 모든 앱 아이콘을 Action 내부에서 Base64 PNG/JPEG Data URI로 인라인 삽입합니다(Safari 단독 SVG에서 깨지는 WebP 원천 차단).

---

## 빠른 시작 (2단계)

> 팁: [웹 빌더(Playground)](https://seungjin051.github.io/appstore-readme-stats/)에서 App Store URL을 붙여넣으면 실시간 미리보기와 아래 2개 코드를 원클릭으로 복사할 수 있습니다.

### 1단계: 프로필 레포에 워크플로 추가

본인 프로필 저장소(`<아이디>/<아이디>`)에 `.github/workflows/appstore-stats.yml` 파일을 추가합니다:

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
      - uses: SeungJin051/appstore-readme-stats@v1
        with:
          # apps, artist_id 중 하나 또는 둘 다 함께 사용 가능
          apps: '362057947,284882215'
          countries: 'kr,us'
          themes: 'apple-light,github-dark'
          target_branch: 'appstore-stats'
```

저장소의 **Actions** 탭 → **Update App Store Stats** → **Run workflow**를 한 번 실행하면 카드가 즉시 생성됩니다.

> **브랜치 안전 보장:** 기본 전용 브랜치 `appstore-stats`에 커밋하므로 `main` 브랜치 커밋 히스토리를 오염시키지 않습니다. 만약 기존에 `Platane/snk` 등이 사용 중인 `output` 브랜치를 지정하더라도 **기존의 다른 파일을 절대 삭제하지 않으며**, SVG 변경점이 없으면 불필요한 커밋을 만들지 않습니다.

### 2단계: `README.md`에 임베딩

#### 권장 — 시스템 다크/라이트 자동 전환 (`<picture>`)

```html
<a href="https://github.com/SeungJin051/appstore-readme-stats">
  <picture>
    <source
      media="(prefers-color-scheme: dark)"
      srcset="
        https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-github-dark.svg
      "
    />
    <source
      media="(prefers-color-scheme: light)"
      srcset="
        https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg
      "
    />
    <img
      alt="App Store Developer Summary"
      src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg"
    />
  </picture>
</a>
```

#### 기본 Markdown (단일 테마)

```markdown
[![App Store Developer Summary](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

---

## 입력 파라미터 명세

| 파라미터            |  필수  |                기본값                | 설명                                                                                                                           |
| :------------------ | :----: | :----------------------------------: | :----------------------------------------------------------------------------------------------------------------------------- |
| `artist_id`         | 조건부 |                 `''`                 | Apple 개발자 계정 ID (`developer/.../id<숫자>`). 해당 계정의 전체 출시 앱 자동 수집 (`artist_id` 또는 `apps` 중 최소 1개 필수) |
| `apps`              | 조건부 |                 `''`                 | 콤마로 구분된 앱 `trackId` 목록 (최대 15개). `artist_id`와 병행 시 중복 제거 후 합산                                           |
| `exclude_apps`      |  선택  |                 `''`                 | 제외할 앱 `trackId` 목록 (`artist_id` 연동 시 구작·테스트 앱을 카드에서 숨길 때 사용)                                          |
| `countries`         |  선택  |                 `us`                 | 콤마로 구분된 ISO-2 국가 코드 (최대 5개국, 예: `kr,us,jp`). 첫 번째 국가의 메타데이터(앱 이름 등)를 우선 적용                  |
| `themes`            |  선택  |      `apple-light,github-dark`       | 생성할 테마 목록 (`appstore-{theme}.svg` 파일명으로 저장)                                                                      |
| `title`             |  선택  |              자동 추출               | 카드 상단 타이틀 커스텀 오버라이드 (예: `Genie · App Store`)                                                                   |
| `hide`              |  선택  |                 `''`                 | 숨길 지표 콤마 구분 (`ratings`, `reviews`, `genre`, `since`)                                                                   |
| `output_dir`        |  선택  |        `dist/appstore-stats`         | 로컬 SVG 출력 디렉토리                                                                                                         |
| `target_branch`     |  선택  |           `appstore-stats`           | 자동 커밋·푸시할 전용 브랜치명 (빈 문자열 지정 시 로컬 생성만 수행)                                                            |
| `commit_message`    |  선택  | `chore: update App Store stats card` | 브랜치 커밋 메시지                                                                                                             |
| `token`             |  선택  |        `${{ github.token }}`         | `target_branch` 푸시에 사용할 토큰 (`permissions: contents: write` 필요)                                                       |
| `fallback_on_error` |  선택  |               `false`                | `true`일 때 조회 실패 시 워크플로 중단 대신 안내용 Fallback SVG 생성                                                           |

---

## 기본 제공 테마

| 테마명        | 배경색    | 추천 용도                                 |
| :------------ | :-------- | :---------------------------------------- |
| `apple-light` | `#FFFFFF` | GitHub 라이트 모드                        |
| `apple-dark`  | `#272729` | Apple 다크 타일 감성 (`#2997ff` 액센트)   |
| `github-dark` | `#0D1117` | GitHub 기본 다크 배경과 자연스러운 일체감 |
| `transparent` | `none`    | 투명 배경 프로필                          |

새 테마 추가는 [`src/themes/index.ts`](src/themes/index.ts) 파일 하나만 수정하면 됩니다. 자세한 방법은 [CONTRIBUTING.md](CONTRIBUTING.md)를 참고해 주세요.

---

## 참고 및 트러블슈팅

- **GitHub 60일 비활성 크론 중지:** 퍼블릭 레포에 60일간 활동이 없으면 GitHub가 스케줄(`cron`) 워크플로를 자동 일시 정지합니다. **Actions** 탭에서 언제든 1클릭으로 재활성화할 수 있습니다.
- **한국 전용 출시 앱:** Apple Lookup API는 국가 미지정 시 미국(`us`) 스토어를 조회합니다. 한국에만 출시된 앱은 반드시 `countries: 'kr'` 또는 `'kr,us'`를 포함해 주세요.
- **GitHub Camo 캐시 갱신:** SVG가 갱신되었는데 README에 이전 카드가 보인다면 이미지 URL 끝에 `?v=2`를 붙여 캐시를 즉시 초기화할 수 있습니다.

## 라이선스

[MIT](LICENSE)
