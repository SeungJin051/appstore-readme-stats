# Technical Architecture & Domain Edge Cases

## 1. Zero-Server Action Pipeline (`src/action/index.ts`)

1. **Parse & Validate:** GitHub Action 입력(`INPUT_*` 환경 변수 또는 CLI 인자)을 Zod 스키마로 검증하고 정규화한다 (정렬된 국가 코드 최대 5개, 중복 제거된 앱 ID 배열, 최대 앱 처리 한도 15개, 테마 목록 검증).
2. **Multi-Storefront Fetch:** 지정된 각 국가(`countries`)에 대해 `https://itunes.apple.com/lookup?id={commaSeparatedIds}&country={cc}&entity=software`를 병렬 호출한다.
3. **Filter & Aggregate:** 국가별 응답을 병합해 포트폴리오 요약 모델(`PortfolioSummary`)을 생성한다.
4. **Icon Inlining:** 카드에 실제로 렌더링될 상위 앱 아이콘(최대 6개)만 병렬 패치하여 Base64 PNG/JPEG Data URI로 변환한다.
5. **Multi-Theme SVG Render:** 순수 TypeScript SVG 템플릿 엔진으로 요청된 모든 `themes`(기본: `apple-light`, `github-dark`)에 대해 `495x195` SVG 문자열을 생성하고 `output_dir/appstore-{theme}.svg`로 저장한다.
6. **Safe Branch Publish:** `target_branch`(기본 `appstore-stats`)가 설정되어 있으면 임시 디렉토리에 해당 브랜치만 체크아웃(미존재 시 orphan 생성)해 생성된 SVG 파일만 복사·커밋·푸시한다. 기존 브랜치의 타 파일은 보존하며, 실제 SVG 내용이 바뀌지 않았으면 커밋을 생략한다.

## 2. Domain Traps & Mandatory Solutions

### Trap A: `artistId` 조회 시 0번 인덱스 아티스트 객체 혼입

- `lookup?id={artistId}&entity=software` 호출 시 `results[0]`은 앱이 아니라 `{ wrapperType: 'artist', artistName: '...' }` 메타데이터다.
- **해결:** 아티스트 이름은 `wrapperType === 'artist'`에서 우선 추출하되, 실제 앱 목록은 반드시 `(wrapperType === 'software' || wrapperType === 'track') && (kind === 'software' || kind === 'mac-software')` 조건으로 필터링한다.

### Trap B: 다국가 스토어프론트(`countries`) 중복 제거 및 가중 평균 별점

- 동일한 앱(`trackId`)이 `kr`과 `us` 양쪽에서 조회될 때 앱 개수가 2개로 뻥튀기되면 안 된다.
- iTunes API의 `userRatingCount`와 `averageUserRating`은 **해당 국가 스토어프론트 단독 수치**다.
- **해결 수식:**
  1. `trackId` 기준으로 앱 메타데이터(버전, 출시일, 아이콘 등)는 첫 번째 유효 응답(주력 국가 우선)을 기준으로 1회만 카운트한다.
  2. 각 앱 및 전체 포트폴리오의 통합 별점은 요청된 모든 국가의 평가 수를 가중치로 합산한다:
     - `totalRatings = sum(count_country)`
     - `weightedRating = totalRatings > 0 ? sum(rating_country * count_country) / totalRatings : 0`
     - 소수점 첫째 자리까지 반올림(`Math.round(val * 10) / 10`)하여 표기한다.

### Trap C: Safari 호환 아이콘 Base64 패치 및 타임아웃 방어

- `artworkUrl512`는 용량이 커서 SVG 크기를 수백 KB로 비대화시키므로 `artworkUrl100`을 사용한다.
- 패치 시 `headers: { Accept: 'image/png,image/jpeg,*/*;q=0.1' }` 및 `AbortSignal.timeout(3000)`을 설정한다.
- 응답 `Content-Type`이 `image/webp`로 내려오지 않도록 방어 검사하고, `image/png` 또는 `image/jpeg`가 아닌 경우 Fallback 아이콘으로 대체한다.
- 출시 앱이 10개여도 화면 Dock에 그려지는 **최대 6개의 아이콘만 패치**하여 응답 지연을 막는다 (`Promise.allSettled` 사용).
- 개별 아이콘 패치 실패 시 전체 카드를 실패 처리하지 않고, 앱 첫 글자가 들어간 깔끔한 그라데이션 스쿼클 SVG 도형으로 대체(Fallback)한다.

### Trap D: 왜 Satori 대신 순수 TypeScript SVG 템플릿 엔진을 쓰는가

- Satori는 한글 렌더링을 위해 수 MB짜리 `.ttf`/`.woff` 폰트 바이너리를 번들/메모리에 로드해야 하며 `.woff2`를 지원하지 않는다.
- 고정 규격(`495x195`) 카드에서는 **순수 SVG 문자열 템플릿(`src/card/renderCard.ts`)**이 외부 의존성 0개, 5ms 미만의 렌더링 속도, 30KB 미만의 가벼운 결과물을 보장하며 **GitHub Action(Node.js)과 GitHub Pages 웹 빌더(브라우저) 양쪽에서 100% 동일하게 재사용**된다.
- Apple 기기에서 네이티브 시스템 폰트(`font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`)를 즉시 활용한다.
- **한글/CJK 말줄임 계산:** 영문/숫자는 글자당 폭 가중치 `0.58`, 한글·한자·일본어(유니코드 범위 체크) 및 이모지는 폭 가중치 `1.0`으로 계산하는 `truncateByVisualWidth(text, maxUnits)` 유틸을 작성해 텍스트 오버플로를 방지한다.
- **Apple Squircle 마스크:** 단순 `rx="8"` 대신 `<defs>` 내에 재사용 가능한 연속 곡률 스쿼클 `<clipPath>`와 `stroke="rgba(128,128,128,0.18)" stroke-width="0.75"` 내부 보더를 적용해 iOS 홈 화면 아이콘 질감을 구현한다.

## 3. Rate Limit & Safe Branch Publishing Protection

1. **분산 실행 & Batch Lookup:** 각 사용자의 GitHub Actions 러너가 개별 IP에서 일 1회만 실행되므로 공용 서버 IP 차단 문제가 근본적으로 제거된다. 또한 복수 `apps` ID는 콤마로 묶어 국가당 단 1회의 HTTP 요청으로 처리하고, 일시적 429/5xx 응답에 대해 지수 백오프 재시도(최대 2회)를 수행한다.
2. **안전한 전용 브랜치 퍼블리싱 (`src/action/publish.ts`):**
   - `main` / `master` 브랜치에 자동 커밋하여 사용자 커밋 히스토리를 오염시키지 않도록 전용 브랜치(`appstore-stats`)를 기본값으로 사용한다.
   - 대상 브랜치가 이미 존재하면 해당 브랜치를 얕게(`--depth 1`) 가져온 뒤 생성된 SVG 파일만 덮어쓰고 기존 다른 파일은 유지한다.
   - `git status --porcelain`에 변경점이 없으면 커밋·푸시를 건너뛰어 불필요한 히스토리 증가를 막는다.
   - 토큰이 로그에 노출되지 않도록 Git 원격 URL 및 에러 출력에서 토큰을 마스킹한다.

## 4. Static Web Playground Architecture (`src/playground/`)

- Vite + React + Tailwind CSS로 정적 번들(`out/`)을 생성하며 `base: './'` 설정으로 GitHub Pages 하위 경로(`/appstore-readme-stats/`)에서도 경로 깨짐 없이 동작한다.
- `.github/workflows/pages.yml`을 통해 `main` 브랜치 푸시 시 GitHub Pages에 자동 배포된다 (외부 호스팅·비용 0원).
- 브라우저 실시간 조회는 iTunes Lookup API JSONP(`callback` 스크립트 로더) + 타임아웃 방어로 CORS 제약 없이 실데이터 프리뷰를 제공하고, 오프라인/차단 시에도 즉시 체험할 수 있는 내장 샘플 프리셋을 함께 제공한다.

## 5. Contributor-Friendly Theme Schema (`src/themes/index.ts`)

외부 기여자가 파일 하나만 수정해 새 테마 PR을 보낼 수 있도록 평탄한 인터페이스를 유지한다.

```ts
export interface CardTheme {
  bg: string // 카드 배경색 ('none' 지원)
  border: string // 외곽 보더 색상
  title: string // 상단 타이틀 텍스트 색상
  textPrimary: string // 주요 수치 색상
  textMuted: string // 보조 라벨 색상
  accent: string // 포인트 배지 색상 (예: #007AFF, #0A84FF)
  star: string // 별점 아이콘 색상 (예: #FF9F0A, #FFB800)
  pillBg: string // 내부 캡슐/배지 배경색
}
```
