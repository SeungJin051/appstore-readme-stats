# Implementation Roadmap & Verification Checklist

각 Phase를 순서대로 진행하며, 명시된 **Verification(완료 조건)**을 통과한 뒤 다음 Phase로 넘어간다.

## Phase 1: 프로젝트 초기 세팅 및 공용 유틸리티 구축

- [x] TypeScript(`strict: true`) + Vite + React + Tailwind CSS + esbuild + Zod + Vitest + ESLint + Prettier(`semi: false`, `singleQuote: true`, `arrowParens: 'avoid'`) 환경 구성
- [x] `src/themes/index.ts` 작성: `apple-light`, `apple-dark`, `github-dark`, `transparent` 4종 기본 테마 정의
- [x] `src/shared/xml.ts` 작성: `escapeXml`, 숫자 축약 포맷터(`1240` -> `1.2K`), CJK 폭 기반 문자열 말줄임(`truncateByVisualWidth`) 구현
- **Verification:** `pnpm typecheck` 및 유틸리티 단위 테스트(`xml.test.ts`, `themes.test.ts`) 통과

## Phase 2: iTunes Lookup 클라이언트 및 다국가 집계 엔진

- [x] `src/services/itunes/schema.ts`: Action/CLI 입력 파라미터 및 iTunes API 응답용 Zod 스키마 정의
- [x] `src/services/itunes/aggregator.ts`:
  - `artistId`와 복수 `apps` 하이브리드 조회 및 `wrapperType === 'track' && kind === 'software'` 필터링
  - 복수 국가(`countries`) 병렬 패치, `trackId` 중복 제거, 평가 수 가중 평균 별점 산출
  - 지원 기기(`iPhone`, `iPad`, `Mac`, `Vision`) 추출 및 최초 출시 연도(`releaseDate`) 계산
- [x] `src/services/itunes/iconFetcher.ts`: 상위 최대 6개 아이콘 병렬 패치, PNG/JPEG Base64 인라인 변환(WebP 차단), 타임아웃/실패 시 이니셜 Fallback 처리
- **Verification:** 모킹된 다국가 iTunes 응답(한국 단독 출시 앱, 한·미 중복 앱, 리뷰 5개 미만 앱, `artistId` 0번 객체 포함 케이스)에 대한 단위 테스트 100% 통과

## Phase 3: 적응형 SVG 카드 렌더러 (`495x195`)

- [x] `src/card/squircle.ts`: 재사용 가능한 스쿼클 `<clipPath>` 및 Fallback 이니셜 아이콘 생성기 작성
- [x] `src/card/renderSpotlight.ts`: 앱 1~2개일 때의 상세 레이아웃(Mode A) 및 Cold-Start 자동 전환 구현
- [x] `src/card/renderPortfolioDock.ts`: 앱 3개 이상일 때의 요약 스탯 + 하단 스쿼클 Dock(Mode B, `+N more` 포함) 구현
- [x] `src/card/renderErrorCard.ts` & `src/card/renderCard.ts`: 안내용 Fallback SVG 및 통합 진입점 구현
- **Verification:** 생성된 모든 모드별 SVG 문자열이 유효한 XML인지 파싱 테스트 통과 및 WebP 미포함·특수문자(`&`, `<`) 안전성 테스트 통과

## Phase 4: GitHub Action 엔트리포인트, 번들링 및 브랜치 퍼블리싱

- [x] `action.yml` 작성: 입력/출력 메타데이터 및 `node20` 실행 설정
- [x] `src/action/config.ts` & `src/action/publish.ts` & `src/action/index.ts` 구현: 입력 파싱 -> 다중 테마 SVG 생성 -> 안전한 전용 브랜치(`appstore-stats`) 커밋/푸시(타 파일 보존, 무변경 시 커밋 생략)
- [x] `pnpm build:action` (`dist/index.js` 번들 생성) 및 로컬 CLI(`pnpm generate`) 검증
- **Verification:** Action 입력 파싱·다중 SVG 파일 생성·브랜치 퍼블리싱(로컬 bare git repo 테스트 포함) 단위 테스트 통과 및 `dist/index.js` 번들 정상 실행 확인

## Phase 5: GitHub Pages 정적 웹 빌더(Playground) 및 오픈소스 문서화

- [x] `src/shared/urlParser.ts`: 다양한 형태의 App Store URL(`apps.apple.com/{cc}/app/.../id{num}`, `developer/.../id{num}`)에서 국가 코드와 ID를 추출하는 파서 및 테스트 작성
- [x] `src/playground/` 구현: 미니멀한 Apple 감성 정적 웹 빌더 UI (URL 붙여넣기, 샘플 프리셋 + 실시간 App Store JSONP 조회, 테마 셀렉터, 옵션 토글, 실시간 `495x195` SVG 프리뷰, 완성형 `.github/workflows/appstore-stats.yml` & README `<picture>` 다크/라이트 자동 전환 스니펫 원클릭 복사 + GitHub Star 유도 토스트)
- [x] `.github/workflows/ci.yml` 및 `.github/workflows/pages.yml` 작성
- [x] 글로벌 오픈소스 기준 영문 `README.md`, 한국어 `README.ko.md`, 새 테마 추가 방법을 안내하는 `CONTRIBUTING.md`, `LICENSE`(MIT) 작성
- **Verification:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build` 전체 무결점 통과
