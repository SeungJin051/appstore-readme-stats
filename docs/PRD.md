# Product Requirements Document (v1 MVP — GitHub Actions + Static Playground)

## 1. Core Goal

비공개(Private) 레포지토리로 상용 앱을 운영하는 iOS·크로스플랫폼 개발자들이 **외부 무료 서버 다운타임 걱정 없이 영구 무중단·0원**으로 자신의 App Store 출시 포트폴리오를 GitHub 프로필 README에 시각화할 수 있는 **GitHub Action (`Developer Summary Card` 생성기)** 및 **GitHub Pages 정적 웹 빌더**를 구축한다.

## 2. GitHub Action Interface (`action.yml`)

사용자는 본인 프로필 레포(`username/username`)에 약 18줄짜리 `.github/workflows/appstore-stats.yml` 워크플로만 추가하면 매일 자동으로 최신 App Store 지표를 담은 SVG 카드가 전용 브랜치(`appstore-stats`)에 갱신된다.

| Input               | Required |               Default                | Description                                                                                                                                           |
| :------------------ | :------: | :----------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `artist_id`         |  조건부  |                 `''`                 | Apple 개발자 계정 ID. 지정 시 해당 계정의 모든 출시 앱을 자동 수집 (`artist_id` 또는 `apps` 중 최소 1개 필수)                                         |
| `apps`              |  조건부  |                 `''`                 | 콤마로 구분된 개별 앱 `trackId` 목록 (예: `123456,789012`). 회사·동아리·개인 계정에 흩어진 앱 합산 지원. `artist_id`와 동시 사용 시 중복 제거 후 병합 |
| `countries`         |   선택   |                 `us`                 | 콤마로 구분된 ISO-2 국가 코드 (예: `kr,us,jp`). 최대 5개국까지 병렬 조회 지원                                                                         |
| `themes`            |   선택   |      `apple-light,github-dark`       | 콤마로 구분된 생성 테마 목록 (`apple-light`, `apple-dark`, `github-dark`, `transparent`). 기본값으로 라이트·다크 SVG 2종을 한 번에 생성               |
| `title`             |   선택   |              자동 추출               | 카드 상단 타이틀 커스텀 오버라이드 (미지정 시 대표 `artistName` 사용, 예: `Genie · App Store`)                                                        |
| `hide`              |   선택   |                 `''`                 | 숨길 지표 콤마 구분 (`ratings`, `reviews`, `genre`, `since`)                                                                                          |
| `output_dir`        |   선택   |        `dist/appstore-stats`         | 생성된 SVG 파일 저장 디렉토리 (`appstore-{theme}.svg` 명명 규칙)                                                                                      |
| `target_branch`     |   선택   |           `appstore-stats`           | 생성된 SVG를 자동 커밋·푸시할 전용 브랜치명 (빈 문자열 지정 시 로컬 파일만 생성하고 푸시 생략)                                                        |
| `commit_message`    |   선택   | `chore: update App Store stats card` | 브랜치 커밋 메시지                                                                                                                                    |
| `token`             |   선택   |        `${{ github.token }}`         | `target_branch` 푸시에 사용할 GitHub 토큰 (`permissions: contents: write` 필요)                                                                       |
| `fallback_on_error` |   선택   |               `false`                | `true`일 경우 업스트림 오류/빈 결과 시 실패 종료 대신 안내용 Fallback SVG 생성                                                                        |

### Action Outputs

- `files`: 생성된 SVG 파일 경로 목록 (줄바꿈 구분)
- `app_count`: 집계된 총 출시 앱 수

## 3. Smart Cold-Start Defense (초기 앱 보호 로직)

인디·주니어 개발자의 초기 앱은 리뷰 수가 적은 경우가 많으므로 민망한 수치가 노출되지 않도록 자동 보정한다.

- 합산 `totalReviews < 5` 이거나 `hide`에 `ratings`가 포함된 경우:
  - `0.0 ★` 또는 `평가 부족` 문구를 절대 노출하지 않는다.
  - 별점 슬롯을 **엔지니어링 지표**(`Shipping Since {최초출시연도}` 또는 단일 앱의 경우 `Latest v{version}` · `iOS {minimumOsVersion}+`)로 자동 대체한다.

## 4. Adaptive Card Layouts (`495px × 195px` 표준 규격)

기존 `github-readme-stats` 카드와 2단 그리드로 나란히 배치했을 때 정확히 정렬되도록 기본 `viewBox="0 0 495 195"` 규격을 준수한다.

### Mode A: Spotlight Layout (수집된 앱이 1~2개일 때)

카드가 비어 보이지 않도록 개별 앱의 디테일을 풍부하게 노출한다.

- **상단 헤더:** 커스텀 타이틀(또는 개발자명) + 우측 상단 `Shipped on App Store` 캡슐 배지
- **메인 영역:**
  - 앱 1개: 좌측 대형 스쿼클 아이콘(`64x64`) + 앱 이름, 카테고리, 최신 버전(`v1.x`), 최소 지원 OS(`iOS 16+`), 지원 디바이스 태그(`iPhone · iPad`) + 우측 별점(5개 이상 시) 또는 첫 출시 연도
  - 앱 2개: 2열 미니 벤토 그리드로 각 앱의 스쿼클 아이콘(`44x44`), 앱 이름, 버전/별점을 나란히 배치

### Mode B: Portfolio Dock Layout (수집된 앱이 3개 이상일 때)

다작 메이커의 누적 임팩트를 강조한다.

- **상단 헤더:** 개발자 타이틀 + 활동 연도 배지(`Since YYYY`)
- **중단 핵심 스탯 그리드 (3~4열):**
  1. `Shipped Apps`: 총 앱 개수
  2. `Avg Rating`: 다국가 가중 평균 별점 (`★ 4.8`, Cold-Start 시 `Platforms` 개수로 대체)
  3. `Total Ratings`: 누적 평가 수 (`1.2K`, Cold-Start 또는 `hide=reviews` 시 `Top Genre`로 대체)
  4. `Top Genre`: 가장 비중이 높은 카테고리 (예: `Productivity`)
- **하단 스쿼클 아이콘 Dock:** 최신 업데이트순(또는 평가순) 상위 최대 6개의 스쿼클 아이콘(`36x36`) 나란히 배치 + 7개 이상일 경우 우측에 `+N more` 배지 표시

## 5. Static Interactive Web Playground (GitHub Pages)

외부 호스팅 없이 GitHub Pages만으로 호스팅되는 정적 설정 생성기 및 실시간 프리뷰어를 제공한다.

- **URL 스마트 파서:** 사용자가 `https://apps.apple.com/kr/app/앱이름/id123456789` 또는 개발자 페이지 URL을 여러 줄 붙여넣으면 정규식으로 `country`(`kr`)와 `id`(`123456789`)를 자동 추출해 설정 상태를 구성한다.
- **실시간 카드 프리뷰:**
  - Action과 동일한 순수 TS SVG 엔진(`src/card/`)을 브라우저에서 직접 실행해 즉시 렌더링한다.
  - 샘플 포트폴리오 프리셋(단일 앱 / 2개 앱 / 다작 6+ 앱 / Cold-Start 초기 앱) 전환과 실제 App Store 실시간 조회(JSONP/Fetch)를 모두 지원한다.
  - 테마 전환, 다크/라이트 배경 미리보기, Cold-Start 토글, 커스텀 타이틀, `hide` 옵션 변경 시 즉시 프리뷰를 갱신한다.
- **2-Step 원클릭 복사 스니펫:**
  1. **Step 1 — Workflow YAML (`.github/workflows/appstore-stats.yml`):** 사용자 입력이 반영된 18줄 완성형 워크플로 복사
  2. **Step 2 — README 스니펫 (`Auto Dark/Light HTML` 권장 탭 + `Markdown` 기본 탭):** 사용자 GitHub 아이디와 `appstore-stats` 브랜치 경로(`raw.githubusercontent.com/...`)가 자동 채워진 `<picture>` 코드 및 오픈소스 레포 링크 포함 마크다운 제공
  3. **Star 전환 유도:** 복사 버튼 클릭 시 완료 토스트와 함께 `Star on GitHub ⭐️` CTA 버튼 노출

## 6. Global-First Documentation

- 루트 `README.md`와 웹 빌더 UI 텍스트는 글로벌 타겟을 위해 **영어(English)**를 기본으로 작성하고, `README.ko.md` 한국어 문서를 별도 링크로 제공한다.
- GitHub Actions 60일 비활성 시 크론 스케줄 자동 중지 제약 및 수동 재실행 방법을 문서에 명시한다.
