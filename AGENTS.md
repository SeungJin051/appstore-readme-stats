# AGENTS.md

## Project Overview

`appstore-readme-stats`는 iOS 및 크로스플랫폼 앱 개발자가 출시한 App Store 프로덕트 지표를 GitHub 프로필 README용 SVG 카드(`Developer Summary Card`)로 시각화해 주는 오픈소스 프로젝트다.
외부 호스팅 서버와 운영 비용이 **영구 0원**이 되도록 **GitHub Actions(정적 SVG 자동 생성·커밋) + GitHub Pages(정적 웹 빌더)** 아키텍처로 동작하며, v1은 회원가입·DB·API 키가 필요 없는 100% 무상태(Stateless) 공개 API 기반으로 동작한다.

## Tech Stack & Environment

- **Runtime & Bundler:** Node.js v22+, TypeScript (`strict: true`), `esbuild` (GitHub Action 단일 번들 `dist/index.js`)
- **Static Web Playground (GitHub Pages):** Vite + React + TypeScript + Tailwind CSS
- **Package Manager:** `pnpm` (Node.js v22+) — `npm`이나 `yarn` 명령어를 절대 사용하지 않는다.
- **Validation & Testing:** Zod (입력 파라미터 및 외부 API 스키마 검증), Vitest (단위 테스트)
- **Formatting:** Prettier (`semi: false`, `singleQuote: true`, `arrowParens: 'avoid'`)

## Commands

- `pnpm dev` : 웹 빌더(Playground) 로컬 개발 서버 실행
- `pnpm build` : GitHub Action 번들(`dist/index.js`) 및 정적 웹 빌더(`out/`) 프로덕션 빌드 검증
- `pnpm build:action` : GitHub Action 단일 번들(`dist/index.js`) 빌드
- `pnpm build:web` : GitHub Pages 정적 웹 빌더(`out/`) 빌드
- `pnpm generate` : 로컬 CLI로 App Store SVG 카드 생성 테스트
- `pnpm typecheck` : `tsc --noEmit` 타입 검사
- `pnpm test` : Vitest 단위 테스트 실행
- `pnpm lint` : ESLint 검사

## Directory Structure

외부 오픈소스 기여자가 테마 PR을 쉽게 올릴 수 있도록 직관적인 모듈 구조를 유지한다.

- `action.yml` : GitHub Marketplace Action 메타데이터 및 입력/출력 정의
- `src/action/` : GitHub Action 엔트리포인트, 다중 테마 SVG 파일 생성, 안전한 전용 브랜치 커밋/푸시
- `src/services/itunes/` : iTunes Lookup API 호출, 다국가 병합, 아이콘 Base64 변환
- `src/card/` : 순수 TypeScript 기반 SVG 템플릿 엔진, 스쿼클 마스크, 텍스트 폭 계산 (Action·웹 빌더 공용)
- `src/themes/` : 카드 컬러 테마 레지스트리 (외부 기여자 PR 핵심 경로)
- `src/shared/` : 공용 유틸리티 (XML 이스케이프, 숫자 포맷터, CJK 폭 말줄임, App Store URL 파서)
- `src/playground/` : GitHub Pages 정적 웹 빌더 (URL 파서, 실시간 카드 프리뷰, YAML & README 코드 생성기)
- `dist/index.js` : GitHub Action 실행용 번들 산출물

## Critical Guardrails (절대 금지 규칙)

1. **외부 이미지 URL 직접 삽입 금지 (README용 SVG):** GitHub Camo 프록시는 SVG 내부의 `<image href="https://...">` 외부 요청을 차단한다. GitHub Action이 생성하는 SVG의 앱 아이콘은 반드시 Node.js에서 패치한 뒤 Base64 Data URI로 인라인 삽입한다.
2. **WebP 포맷 인코딩 금지:** Safari 브라우저는 단독 SVG 내부의 Base64 `image/webp`를 디코딩하지 못한다. 아이콘 패치 시 반드시 `image/png` 또는 `image/jpeg`로 요청·인코딩한다.
3. **비즈니스 텍스트 무검증 삽입 금지:** 앱 이름(`trackName`), 개발자명(`sellerName`), 카테고리명의 `&`, `<`, `>`, `"`, `'` 문자는 반드시 XML 이스케이프 함수를 거친 뒤 SVG에 주입한다.
4. **안전한 에러 처리 및 브랜치 보호:**
   - 앱 조회 실패나 잘못된 입력 시 깨진 XML을 절대 출력하지 않는다. 에러 발생 시 유효한 안내용 Fallback SVG를 생성할 수 있어야 하며, Action 실행 시 명확한 오류 메시지를 로그로 남긴다.
   - `target_branch` 푸시 시 기존 브랜치의 다른 파일(예: `Platane/snk`의 스네이크 SVG)을 절대 삭제하거나 `main` 브랜치를 강제 덮어쓰기(`--force`)하지 않는다. 변경 사항이 없으면 불필요한 커밋을 만들지 않는다.
5. **무상태·무서버 원칙 유지:** v1에는 외부 호스팅 백엔드, 데이터베이스, 인증, `.p8` 프라이빗 키 업로드 기능을 추가하지 않는다. (향후 v2에서 로컬 GitHub Action Secrets 기반 `.p8` 다운로드 집계를 확장할 수 있는 구조만 열어둔다.)

## Agent Workflow

1. 코드를 작성하기 전에 `docs/ARCHITECTURE.md`의 아키텍처와 가드레일을 확인한다.
2. 변경 후 `pnpm typecheck && pnpm lint && pnpm test`를 모두 통과시켜 검증한다.
3. Action 또는 SVG 렌더러 코드를 수정한 경우 `pnpm build:action`으로 `dist/index.js`를 최신 상태로 유지한다.
4. 커밋 메시지는 Conventional Commits(`feat:`, `fix:`, `docs:`, `refactor:`, `test:`) 규칙을 따른다.
