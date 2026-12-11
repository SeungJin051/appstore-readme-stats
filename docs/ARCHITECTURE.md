# Technical Architecture & Domain Edge Cases

## 1. Zero-Server Action Pipeline (`src/action/index.ts`)

1. **Parse & Validate:** GitHub Action 입력(`INPUT_*` 환경 변수 또는 CLI 인자)을 Zod 스키마로 검증하고 정규화한다 (국가 코드 최대 5개·기본 `us`, 직접 지정 앱 ID 최대 15개, 제외 앱 ID `exclude_apps` 최대 50개, 테마 목록 검증·기본 `auto`, `output_dir` 워크스페이스 경계 검증, `target_branch` git ref 규칙 검증).
2. **Multi-Storefront Fetch:** 지정된 각 국가(`countries`)에 대해 동시성 제한(최대 3개) 하에 Apple 공개 iTunes Lookup API를 호출한다:
   - `artist_id`: `https://itunes.apple.com/lookup?id={artistId}&country={cc}&entity=software&limit=200`
   - `apps`: `https://itunes.apple.com/lookup?id={commaSeparatedIds}&country={cc}&entity=software`
   - 일시적 `429`/`5xx`/네트워크 오류만 `Retry-After` + 지터 백오프로 재시도하며, 영구 `4xx`·잘못된 JSON은 즉시 중단한다.
3. **Filter & Aggregate:** 국가별 응답을 병합해 포트폴리오 요약 모델(`PortfolioSummary`)을 생성한다.
4. **Icon Inlining:** 카드에 실제로 렌더링될 상위 앱 아이콘(최대 6개)만 병렬 패치하여 Base64 PNG/JPEG Data URI로 변환한다.
5. **Multi-Theme SVG Render:** 순수 TypeScript SVG 템플릿 엔진으로 요청된 모든 `themes`(기본: `auto`)에 대해 `495x195` SVG 문자열을 생성하고 `output_dir/appstore-{theme}.svg`로 저장한다.
6. **Safe Branch Publish:** `target_branch`(기본 `appstore-stats`)가 설정되어 있으면 임시 디렉토리에 해당 브랜치만 체크아웃(미존재 시 orphan 생성)해 생성된 SVG 파일만 복사(`git add -f --`)·커밋·푸시한다. 기존 브랜치의 타 파일은 보존하며, `git diff --cached --quiet` 기준으로 변경이 없으면 커밋을 생략한다.

## 2. Domain Traps & Mandatory Solutions

### Trap A: `artistId` 조회 시 0번 인덱스 아티스트 객체 혼입 및 기본 `limit=50` 절단

- `lookup?id={artistId}&entity=software` 호출 시 `results[0]`은 앱이 아니라 `{ wrapperType: 'artist', artistName: '...' }` 메타데이터이며, `limit`을 생략하면 Apple API가 최대 50개 앱까지만 반환한다.
- **해결:** `limit=200`을 명시하고 아티스트 이름은 `wrapperType === 'artist'`에서 우선 추출하되, 실제 앱 목록은 `(wrapperType === 'software' || wrapperType === 'track') && (kind === 'software' || kind === 'mac-software')` 조건으로 필터링한다.

### Trap B: 다국가 스토어프론트(`countries`) 중복 제거 및 가중 평균 별점

- 동일한 앱(`trackId`)이 `kr`과 `us` 양쪽에서 조회될 때 앱 개수가 2개로 뻥튀기되면 안 된다.
- iTunes API의 `userRatingCount`와 `averageUserRating`은 **해당 국가 스토어프론트 단독 수치**다.
- **해결 수식:**
  1. `trackId` 기준으로 앱 메타데이터(버전, 출시일, 아이콘 등)는 첫 번째 유효 응답(주력 국가 우선)을 기준으로 1회만 카운트한다.
  2. 유효 별점(`userRatingCount > 0 && averageUserRating > 0`)이 있는 스토어프론트만 가중치로 합산한다:
     - `totalRatings = sum(count_country)`
     - `weightedRating = totalRatings > 0 ? sum(rating_country * count_country) / totalRatings : 0`
     - 소수점 첫째 자리까지 반올림(`Math.round(val * 10) / 10`)하여 표기한다.

### Trap C: Safari 호환 Retina 아이콘 Base64 패치 및 보안 방어

- `artworkUrl512`는 용량이 커서 SVG를 비대화시키므로 Apple은 `mzstatic.com`에 한해 `200x200bb` Retina 썸네일을 우선 시도하고 실패 시 원본 `100x100bb`로 자동 폴백한다.
- Google Play 아이콘(`play-lh.googleusercontent.com` / `lh*.googleusercontent.com`)은 기본 요청이나 `-rw` 플래그에서 WebP를 반환할 수 있으므로, 기존 suffix를 제거한 뒤 **`=s200-rp` (200px PNG 강제)** → 실패 시 **`=s200-rj` (200px JPEG 강제)** 순으로 정규화한다.
- 패치 시 `https:` 스킴만 허용하고 `headers: { Accept: 'image/png,image/jpeg,*/*;q=0.1' }`, `AbortSignal.timeout(3000)`, 최대 `256 KiB` 바이트 상한을 강제한다.
- 응답 `Content-Type` 헤더를 신뢰하지 않고 오직 **바이너리 매직 바이트**(8바이트 PNG 시그니처 또는 3바이트 JPEG SOI)만 검증하여 `image/webp` 및 위조 페이로드를 차단한다.
- 출시 앱이 많아도 Dock에 그려지는 **최대 6개의 아이콘만 패치**한다(`Promise.allSettled`).
- 개별 아이콘 패치 실패 시 전체 카드를 실패 처리하지 않고, 앱 첫 그래핌 이니셜이 들어간 단색 스쿼클 SVG 도형(무그라데이션)으로 대체(Fallback)한다.
- **Safari/WebKit 흐림 방지:** `<image>` 자체를 `<g filter="url(#product-shadow)">`로 감싸면 Safari에서 비트맵이 저해상도로 래스터화되므로, 그림자 실루엣 `<path>`만 필터로 렌더링하고 `<image>`는 그 위에 필터 없이 배치한다.

### Trap D: 왜 Satori 대신 순수 TypeScript SVG 템플릿 엔진을 쓰는가

- Satori는 한글 렌더링을 위해 수 MB짜리 `.ttf`/`.woff` 폰트 바이너리를 번들/메모리에 로드해야 하며 `.woff2`를 지원하지 않는다.
- 고정 규격(`495x195`) 카드에서는 **순수 SVG 문자열 템플릿(`src/card/renderCard.ts`)**이 외부 의존성 0개, 5ms 미만의 렌더링 속도, 아이콘 개수에 따라 약 `15–70 KB`의 경량 결과물을 보장하며 **GitHub Action(Node.js)과 GitHub Pages 웹 빌더(브라우저) 양쪽에서 100% 동일하게 재사용**된다.
- Apple 기기에서 네이티브 시스템 폰트(`FONT_DISPLAY`: `'SF Pro Display', system-ui, -apple-system, ...` / `FONT_TEXT`: `'SF Pro Text', system-ui, -apple-system, ...`)를 즉시 활용한다.
- **한글/CJK·이모지 말줄임 계산:** `Intl.Segmenter` + NFC 정규화로 결합 이모지(ZWJ)·국기·조합형 한글을 깨뜨리지 않고, ASCII `0.58` / CJK·이모지 `1.0` 폭 가중치로 `truncateByVisualWidth(text, maxUnits)`를 계산한다.
- **XML 안전성:** `escapeXml`은 XML 1.0 제어 문자, 짝 없는 UTF-16 서로게이트, 줄바꿈을 제거한 뒤 5종 XML 엔티티를 이스케이프한다.
- **Apple Squircle 마스크:** 단순 `rx="8"` 대신 `<defs>` 내에 재사용 가능한 연속 곡률 스쿼클 `<clipPath>`와 `stroke="rgba(128,128,128,0.18)" stroke-width="0.75"` 내부 보더를 적용한다.

### Trap E: Google Play Store 공개 HTML 파싱, 글로벌 지표 및 `show_downloads` 대칭 정책

- Google Play는 Apple의 iTunes Lookup과 같은 무인증 공식 JSON API를 제공하지 않는다. 따라서 `src/services/playstore/`는 외부 스크래퍼 의존성 없이 공개 `play.google.com` HTML만 동시성 제한(최대 3개)·`3 MiB` 상한으로 직접 조회한다(`robots.txt`에서 차단하는 `/store/search` 및 `batchexecute` RPC는 사용하지 않는다).
- **2계층 파싱 & Graceful Degradation:**
  1. 1차(필수·안정): `<script type="application/ld+json">` (`SoftwareApplication`)에서 앱명·개발자명·카테고리·아이콘 URL·평점·평점 수를 Zod 스키마로 검증 추출한다.
  2. 2차(보강·옵셔널): `AF_initDataCallback` `ds:5`에서 버전, 최소 Android 버전, Unix epoch 기반 출시 연도, 설치 수를 추출하되, `"Varies with device"`(및 현지화 변형)는 빈 값으로 정규화한다. Google 내부 배열 구조가 바뀌어 2차 파싱이 실패하더라도 1차 JSON-LD만으로 기본 카드가 정상 생성된다.
- **글로벌 지표 중복 합산 금지:** Apple과 달리 Google Play 평점 수·설치 수는 글로벌 기준이므로 다국가 합산을 수행하지 않고 단일 `play_country`(`gl`) + `play_lang`(`hl`)로만 조회한다.
- **App Store 완전 대칭 (`show_downloads: false` 기본값):** App Store 카드와 나란히 배치했을 때 100% 대칭되도록 다운로드 수는 기본 비활성화(`false`)이며, 원하는 경우 `show_downloads: 'true'`로 옵트인 노출한다.
- **주간 Canary CI:** `.github/workflows/playstore-canary.yml`이 주 1회 라이브 Google Play 파싱 정상 동작을 점검한다.

### Trap F: 크로스플랫폼 통합 카드(`card_mode: 'unified' | 'both'`) 동일 앱 중복 제거 엔진

- App Store와 Google Play에 동시 출시한 동일 앱은 앱 ID 체계(숫자 `trackId` vs 역도메인 패키지명)와 부제 표기가 서로 다르므로, 단순 합산 시 출시 앱 수와 평점이 왜곡된다.
- **3단계 안전 중복 제거 (`src/services/unified/merger.ts`):**
  1. **Tier 0 (`pair_apps` 수동 매핑):** 사용자가 명시한 `6473753684=com.anthropic.claude`(순서 무관) 쌍을 최우선으로 병합한다.
  2. **Tier 1 (1:1 단일 앱 자동 병합):** 양 스토어에 각각 앱이 1개씩만 존재하면 이름 차이와 무관하게 무조건 1장으로 병합하여 양대 마켓 비교 시트(`App Store ★` | `Google Play ★` | `Category`)로 렌더링한다.
  3. **Tier 2 (충돌 안전 제목 정규화):** `by <개발자명>` 및 부제 구분자(`:`, `-`, `|`, `—`)를 제거한 정규화 키로 1:1 유일 일치하는 쌍만 병합한다. 부분 문자열 포함 매칭을 금지하여 `YouTube` ↔ `YouTube Kids`, `Google` ↔ `Google Maps` 같은 오병합을 원천 차단한다.
- **공통 지표 대칭 유지 및 아이콘 재사용:** 통합 카드(`mobile-{theme}.svg`)는 `show_downloads`를 항상 무시하고 양 스토어 공통 지표(평점·리뷰 수 가중 합산·플랫폼)만 표시한다. `inlineTopAppIcons`는 이미 유효한 PNG/JPEG Data URI가 채워진 앱 아이콘을 재패치하지 않아 `card_mode: 'both'`에서도 중복 네트워크 요청이 발생하지 않는다.

### Trap G: Apple Bento README 키트 (GitHub Stats · Header · Liquid Glass Stack · Photo/Carousel · Web OG Cards)

- **무서버 GitHub Stats (`src/services/github/`, `src/card/renderGitHubStats.ts`):** 외부 호스팅 서버의 `503` 중단·공용 토큰 한도를 원천 차단하기 위해 GitHub Actions 내부에서 `GITHUB_TOKEN`으로 GraphQL API(`contributionsCollection`, repositories, languages)를 우선 조회하며, 토큰이 없거나 로컬 CLI·웹 빌더 브라우저 환경에서는 공개 REST API(`fetchGitHubStatsViaRest`)로 자동 폴백한다.
- **프로필 헤더 & 리퀴드 글래스 기술 스택 (`src/card/renderProfileHeader.ts`, `src/card/renderTechStack.ts`, `src/card/techIcons.ts`):** `header-{theme}.svg`는 2열 카드(`430px × 2`)와 칼같이 정렬되는 `868×136` 규격이며, 아바타는 Base64 PNG/JPEG 스쿼클로 인라인된다. `stack-{theme}.svg`는 외부 아이콘 CDN 없이 25+종 인라인 `24×24` 벡터 로고와 공식 브랜드 틴트 + 광학 하이라이트(Liquid Glass)로 렌더링되며, Apple HIG 원칙에 따라 `font-weight="500"`을 사용하지 않는다.
- **사진 / 순수 CSS 캐러셀 (`src/services/media/`, `src/card/renderMediaCard.ts`):** 1장은 단독 프레임 사진(`card` `495×310` 또는 100% `wide` `868×380`), 2~4장은 `@keyframes` 기반 순수 CSS 크로스페이드 캐러셀로 렌더링한다. 원격 HTTPS 또는 워크스페이스 경계 내 상대 경로(`.png`/`.jpg`, `..` 탈출 차단)만 허용하며 최대 `1 MiB`·바이너리 매직 바이트 검증으로 WebP를 차단한다.
- **웹 프로젝트 Apple OG 공유카드 (`src/services/web/`, `src/card/renderWebProjectCard.ts`):** 프로젝트 URL(최대 4개)마다 개별 클릭 가능한 `web-1..4-{theme}.svg`를 생성한다. 사설/루프백 호스트(SSRF)를 차단한 뒤 HTML `<head>` 최대 `256 KiB`만 읽어 `og:image`·`twitter:image`·`apple-touch-icon`·`og:title`·`og:description`을 추출하고 PNG/JPEG 매직 바이트 검증 후 Base64로 인라인한다. `web_layout: 'card'`(`495×346`)와 `1.91:1` 원본 비율을 유지하는 `web_layout: 'wide'`(`868×248`)를 모두 지원하며, OG 이미지가 없거나 WebP 전용인 사이트는 자동으로 컴팩트 Apple 리치 링크(`868×148` 좌측 `116×116` 타일 / `495×226`)로 축소 렌더링한다.

## 3. Rate Limit & Safe Branch Publishing Protection

1. **분산 실행 & Batch Lookup:** 각 사용자의 GitHub Actions 러너가 개별 IP에서 일 1회만 실행되므로 공용 서버 IP 차단 문제가 근본적으로 제거된다. 복수 `apps` ID는 콤마로 묶어 국가당 단 1회 요청하며, Google Play는 동시성 제한(3개)과 `Retry-After` 기반 백오프를 적용한다.
2. **안전한 전용 브랜치 퍼블리싱 (`src/action/publish.ts`):**
   - `main` / `master` 브랜치에 자동 커밋하여 사용자 커밋 히스토리를 오염시키지 않도록 전용 브랜치(`appstore-stats`)를 기본값으로 사용한다.
   - Git 인증 토큰은 원격 URL이나 `.git/config`에 기록하지 않고 `GIT_CONFIG_COUNT` 환경 변수의 HTTP `AUTHORIZATION: basic ...` 헤더로만 주입하며, 5계층 `sanitizeSecret`으로 원문·URL 인코딩·Base64 토큰 노출을 차단한다.
   - 대상 브랜치가 이미 존재하면 `refs/heads/{branch}`로 명시적 얕은 fetch(`--depth 1`) 후 생성된 SVG만 `git add -f --`로 스테이징하여 기존 다른 파일(예: `Platane/snk`)을 보존한다.
   - `git diff --cached --quiet` 기준으로 변경이 없으면 커밋·푸시를 건너뛰며, 동시 워크플로 충돌 시 non-fast-forward 재시도(최대 2회)를 수행한다.

## 4. Static Web Playground Architecture (`src/playground/`)

- Vite + React + Tailwind CSS로 정적 번들(`out/`)을 생성하며 `base: './'` 설정으로 GitHub Pages 하위 경로(`/appstore-readme-stats/`)에서도 경로 깨짐 없이 동작한다.
- `.github/workflows/pages.yml`을 통해 `main` 브랜치 푸시 시 GitHub Pages에 자동 배포된다 (외부 호스팅·비용 0원).
- App Store 브라우저 실시간 조회는 iTunes Lookup API JSONP(`callback` 스크립트 로더) + `Promise.allSettled` + 타임아웃 방어로 CORS 제약 없이 실데이터 프리뷰를 제공한다.
- Google Play는 `play.google.com`이 브라우저 CORS 및 JSONP를 차단하므로 영구 0원 무서버 원칙을 유지하기 위해 프록시 서버를 두지 않고, URL/패키지 파싱 + 레이아웃 목업 프리뷰 + 정확한 Workflow YAML/README 스니펫 생성을 제공한다(실데이터는 GitHub Actions 실행 시 자동 수집).

## 5. Contributor-Friendly Theme Schema (`src/themes/index.ts`)

외부 기여자가 테마 레지스트리(`src/themes/index.ts`)에 팔레트 1개를 추가하고 Action 번들(`dist/index.js`)만 다시 빌드하면 카드 렌더러·CLI·Action·웹 빌더 UI에 자동 반영된다. `auto` 및 `transparent`는 `@media (prefers-color-scheme:dark)`로 OS 다크 모드에 자동 반응한다.

```ts
export interface CardTheme {
  bg: string // 카드 배경색 ('none' 지원)
  border: string // 외곽 보더 색상
  title: string // 상단 타이틀 텍스트 색상
  textPrimary: string // 주요 수치 색상
  textMuted: string // 보조 라벨 색상 (WCAG AA 권장)
  accent: string // 포인트 색상 (예: #0066cc, #2997ff)
  star: string // 별점 아이콘 색상 (모노크롬 #1d1d1f / #ffffff 등)
  pillBg: string // 내부 캡슐/배지 배경색
}

export interface ThemeDefinition extends CardTheme {
  label: string // 웹 빌더 표시 이름
  appearance: 'light' | 'dark' | 'auto' // 프리뷰 배경 및 <picture> 매칭 기준
}
```
