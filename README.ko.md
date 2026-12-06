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
  - **Mode A (1~2개 앱):** Apple App Store 제품 시트 또는 중앙 헤어라인 2열 분할
  - **Mode B (3개 이상 앱):** 핵심 요약 스펙 바 + Apple 연속 곡률 스쿼클 아이콘 Dock(최대 6개 + `+N`)
- **GitHub Camo & Safari 완벽 호환:** 모든 앱 아이콘을 Action 내부에서 Base64 PNG/JPEG Data URI로 인라인 삽입합니다(Safari 단독 SVG에서 깨지는 WebP 원천 차단).

---

## 빠른 시작 (3단계)

> **가장 빠른 방법:** [인터랙티브 웹 빌더](https://seungjin051.github.io/appstore-readme-stats/)에서 우측 상단 **`한국어`**를 누르고 App Store 링크와 GitHub 아이디를 입력하면, **GitHub 파일 생성·실행·README 수정 바로가기 링크**까지 자동으로 만들어집니다.

### 시작 전 확인

1. 본인 GitHub 아이디와 똑같은 이름의 **Public** 프로필 레포(예: `SeungJin051/SeungJin051`)가 있어야 합니다.
   > 프로필 레포가 **Private**이면 `raw.githubusercontent.com` 이미지가 README에서 엑박으로 표시됩니다.
2. 내 App Store ID 확인 방법:
   - **앱 ID (`apps`):** App Store에서 앱 공유 링크 복사 → `/id` 뒤의 숫자가 앱 ID입니다.
     예: `https://apps.apple.com/us/app/claude-by-anthropic/id`**`6473753684`** → `6473753684`
   - **개발자 ID (`artist_id`):** 앱 상세 페이지에서 개발자명 클릭 → `/id` 뒤의 숫자가 개발자 ID입니다.
     예: `https://apps.apple.com/kr/developer/kakao-corp/id`**`362057950`** → `362057950`

### 1단계: 워크플로 파일 만들기

본인 프로필 레포(`<내아이디>/<내아이디>`)에서 **Add file → Create new file**을 누르고, 파일명에 **`.github/workflows/appstore-stats.yml`**을 그대로 입력한 뒤(`/`를 치면 폴더가 자동 생성됩니다) 아래 내용을 붙여넣고 `main`에 커밋합니다:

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
          # apps, artist_id 중 하나 또는 둘 다 함께 사용 가능
          apps: '6473753684,6448311069,333903271'
          countries: 'kr,us'
          themes: 'auto'
          target_branch: 'appstore-stats'
```

### 2단계: Actions 탭에서 최초 1회 실행하기 (필수!)

스케줄(`cron`)은 매일 한국 시간 오전 9시에 실행되므로, 처음에는 수동으로 1번 눌러야 SVG 파일이 바로 생성됩니다:

1. 프로필 레포 상단의 **Actions** 탭 클릭
2. 왼쪽 목록에서 **Update App Store Stats** 선택
3. 우측 **Run workflow → Run workflow** 클릭
4. 약 15초 뒤 초록색 체크가 뜨면 완료! 전용 브랜치 `appstore-stats`에 `appstore-auto.svg` 파일이 생성됩니다(`main` 브랜치 히스토리는 전혀 건드리지 않습니다).

> **만약 `403 Permission denied` 오류가 뜬다면:** 프로필 레포 **Settings → Actions → General → Workflow permissions**에서 **Read and write permissions**를 체크하고 저장한 뒤 다시 실행하세요.

### 3단계: 프로필 `README.md`에 카드 임베딩

아래 코드의 **`YOUR_USERNAME`**을 본인 GitHub 아이디(예: `SeungJin051`)로 **정확하게** 바꿔서 붙여넣으세요.

#### 기본 — 마크다운 1줄 (`appstore-auto.svg`, OS 다크/라이트 자동 반응)

```markdown
[![App Store Developer Summary](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

#### 선택 옵션 — GitHub 테마 설정 100% 연동 (`<picture>`)

OS는 라이트인데 GitHub만 다크모드로 쓰는 등 GitHub 설정과 정확히 맞추고 싶다면, 1단계에서 `themes: 'apple-light,github-dark'`로 설정하고 아래 HTML을 사용하세요:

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

---

## 상황별 복붙 레시피

<details>
<summary><strong>1. 초기 인디 / 취준생 앱 1개 (한국 스토어 + Cold-Start 자동 방어)</strong></summary>

리뷰가 5개 미만인 경우 `0.0 ★` 대신 `Shipping Since`와 `Latest v{버전}`이 자동으로 표시됩니다.

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    apps: '6754769898'
    countries: 'kr,us'
    themes: 'apple-light,github-dark'
```

</details>

<details>
<summary><strong>2. 개인 개발자 계정 + 회사·동아리 앱 합산 + 구작 제외</strong></summary>

개인 계정의 모든 앱을 자동 수집하면서 회사/동아리 앱을 추가하고, 숨기고 싶은 옛날 테스트 앱은 `exclude_apps`로 제외합니다.

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    artist_id: '123456789'
    apps: '6473753684,333903271'
    exclude_apps: '999888777'
    countries: 'kr,us'
    title: 'SeungJin'
    themes: 'apple-light,github-dark'
```

</details>

<details>
<summary><strong>3. 글로벌 다국가 가중 평균 평점 복원</strong></summary>

최대 5개국 스토어를 병렬 조회합니다. 첫 번째 국가의 메타데이터(앱 이름 등)가 우선 적용되며, 평점은 앱 수 중복 없이 전 국가 평가 수 가중 평균으로 합산됩니다.

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    artist_id: '123456789'
    countries: 'kr,us,jp,gb,de'
    themes: 'apple-light,apple-dark'
```

</details>

<details>
<summary><strong>4. 다른 495×195 프로필 카드와 2열 나란히 배치하기</strong></summary>

```html
<p align="center">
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
        width="49%"
        valign="top"
        alt="App Store Developer Summary"
        src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg"
      />
    </picture>
  </a>
  <!-- 여기에 width="49%" valign="top" 속성의 두 번째 프로필 카드를 나란히 배치하세요 -->
</p>
```

</details>

---

## 입력 파라미터 명세

| 파라미터            |  필수  |                기본값                | 설명                                                                                                                           |
| :------------------ | :----: | :----------------------------------: | :----------------------------------------------------------------------------------------------------------------------------- |
| `artist_id`         | 조건부 |                 `''`                 | Apple 개발자 계정 ID (`developer/.../id<숫자>`). 해당 계정의 전체 출시 앱 자동 수집 (`artist_id` 또는 `apps` 중 최소 1개 필수) |
| `apps`              | 조건부 |                 `''`                 | 콤마로 구분된 앱 `trackId` 목록 (최대 15개). `artist_id`와 병행 시 중복 제거 후 합산                                           |
| `exclude_apps`      |  선택  |                 `''`                 | 제외할 앱 `trackId` 목록 (`artist_id` 연동 시 구작·테스트 앱을 카드에서 숨길 때 사용)                                          |
| `countries`         |  선택  |                 `us`                 | 콤마로 구분된 ISO-2 국가 코드 (최대 5개국, 예: `kr,us,jp`). 첫 번째 국가의 메타데이터(앱 이름 등)를 우선 적용                  |
| `themes`            |  선택  |                `auto`                | 생성할 테마 목록 (`appstore-{theme}.svg`). 기본 `auto`는 SVG 1장으로 라이트/다크 자동 전환                                     |
| `title`             |  선택  |              자동 추출               | 카드 상단 타이틀 커스텀 오버라이드                                                                                             |
| `hide`              |  선택  |                 `''`                 | 숨길 지표 콤마 구분 (`ratings`, `reviews`, `genre`, `since`)                                                                   |
| `output_dir`        |  선택  |        `dist/appstore-stats`         | 로컬 SVG 출력 디렉토리                                                                                                         |
| `target_branch`     |  선택  |           `appstore-stats`           | 자동 커밋·푸시할 전용 브랜치명 (빈 문자열 지정 시 로컬 생성만 수행, 기존 타 파일 보존)                                         |
| `commit_message`    |  선택  | `chore: update App Store stats card` | 브랜치 커밋 메시지                                                                                                             |
| `token`             |  선택  |        `${{ github.token }}`         | `target_branch` 푸시에 사용할 토큰 (`permissions: contents: write` 필요)                                                       |
| `fallback_on_error` |  선택  |               `false`                | `true`일 때 조회 실패 시 워크플로 중단 대신 안내용 Fallback SVG 생성                                                           |

---

## 기본 제공 테마

| 테마명        | 배경색                | 추천 용도                                         |
| :------------ | :-------------------- | :------------------------------------------------ |
| `auto`        | `#FFFFFF` ↔ `#0D1117` | **기본값** — SVG 1장으로 OS 라이트/다크 자동 전환 |
| `apple-light` | `#FFFFFF`             | GitHub 라이트 모드                                |
| `apple-dark`  | `#272729`             | Apple 다크 타일 감성 (`#2997ff` 액센트)           |
| `github-dark` | `#0D1117`             | GitHub 기본 다크 배경과 자연스러운 일체감         |
| `transparent` | `none`                | 투명 배경 프로필                                  |

새 테마 추가는 [`src/themes/index.ts`](src/themes/index.ts) 파일 하나만 수정하면 됩니다. 자세한 방법은 [CONTRIBUTING.md](CONTRIBUTING.md)를 참고해 주세요.

---

## 자주 겪는 문제 (FAQ)

- **README에 이미지가 엑박(깨진 아이콘)으로 떠요:**
  1. **2단계 (`Run workflow`)**를 1회 실행해서 `appstore-stats` 브랜치가 실제로 생성되었는지 확인해 주세요.
  2. 프로필 레포(`<아이디>/<아이디>`)가 **Public**인지 확인해 주세요 (Private 레포의 `raw.githubusercontent.com` 이미지는 README에 표시되지 않습니다).
  3. URL의 `YOUR_USERNAME`에 오타가 없는지, 그리고 파일명(`appstore-apple-light.svg`, `appstore-transparent.svg` 등)이 워크플로의 `themes:` 값과 일치하는지 확인해 주세요.
- **Actions에서 `403 Permission denied` 오류가 떠요:**
  프로필 레포 **Settings → Actions → General → Workflow permissions**에서 **Read and write permissions**를 켜고 다시 실행해 주세요.
- **한국 전용 출시 앱이 검색되지 않아요:**
  Apple Lookup API는 국가 미지정 시 미국(`us`) 스토어를 조회합니다. 한국 앱은 반드시 `countries: 'kr'` 또는 `'kr,us'`를 포함해 주세요.
- **새 버전/리뷰를 지금 바로 반영하고 싶어요:**
  Actions 탭에서 **Run workflow**를 누르면 약 15초 안에 갱신됩니다. 더 자주 자동 갱신하려면 `cron: '0 */6 * * *'`(6시간마다)로 바꾸세요. GitHub Camo 캐시가 남아 이전 카드가 보이면 이미지 URL 끝에 `?v=2`를 붙이면 즉시 갱신됩니다.
- **GitHub 60일 비활성 크론 중지:**
  퍼블릭 레포에 60일간 활동이 없으면 GitHub가 스케줄(`cron`) 워크플로를 자동 일시 정지합니다. **Actions** 탭에서 언제든 1클릭으로 재활성화할 수 있습니다.

## 라이선스

[MIT](LICENSE)
