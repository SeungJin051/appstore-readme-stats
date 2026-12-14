# Changelog

All notable changes to `appstore-readme-stats` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.2] - 2026-12-14

### Fixed

- **Prevent 2-Column Wrapping on GitHub Profile READMEs**: Switched generated README card widths from fixed `width="430"` / `width="868"` to responsive `width="49%"` / `width="99%"` (with consistent `<p align="left">`) so side-by-side cards stay on one row inside GitHub's ~846px Profile README container as well as narrower viewports.

### Removed

- **Photo & Carousel (`media`) Module**: Removed `media_items`, `media_title`, `media_layout`, `media_interval`, `renderMediaCard`, and the Web Builder photo uploader so users rely on GitHub README's native image embedding while keeping the kit focused on 6 core developer modules (`header`, `github`, `oss`, `stack`, `web`, `stores`).

## [1.4.1] - 2026-12-14

### Changed

- **Widget-First Card Headers (No Repeated User Names / Handles)**:
  - Removed redundant `@handle` from Profile Header (`header-{theme}.svg`) so the GitHub profile sidebar handle is not repeated.
  - Updated GitHub Stats (`github-{theme}.svg`) default header to `Activity` / `GitHub` (`Since YYYY`) instead of repeating the user's name and `@handle`.
  - Updated App Store, Google Play, and Unified store cards to default to clean widget titles (`App Store`, `Google Play`, `Mobile Apps`, and `Store · Category` subtitle on Single App Spotlight) while preserving custom `title` overrides.

### Added

- **Full Store URL Pairing (`pair_apps`) & Visual Pair Builder**: `parseAppPairs` now accepts full App Store (`https://apps.apple.com/.../id...`) and Google Play (`https://play.google.com/store/apps/details?id=...`) URLs directly (in either order), and the Web Builder replaces raw `id=pkg` input with a 2-field URL pair builder with app autocomplete and removable pair chips.

## [1.4.0] - 2026-12-14

### Added

- **Apple Bento README Kit (Zero-Server Multi-Card Suite)**:
  - **Profile Header (`header-{theme}.svg`, `868×136`)**: Editorial banner with display name, role, bio, optional location note, and optional Base64-inlined GitHub avatar squircle.
  - **Zero-Server GitHub Stats (`github-{theme}.svg`, `495×195`)**: GraphQL + REST fallback stats (Stars, Commits, PRs, Issues, Top Languages) with `github_include_private` and `github_hide` options — zero hosted backend or 503 downtime.
  - **Open Source Contributions (`oss-{theme}.svg`, `495×195`)**: Showcases external public repositories with merged PRs, squircle owner avatars, stars, language indicators, `oss_sort` (`stars` | `prs`), `oss_include` allowlist (with interactive repo picker in Web Builder), and `oss_exclude` filtering.
  - **Tech Stack (`stack-{theme}.svg`, `495×195`)**: Brand-colored Apple Liquid Glass badges with 49 curated inline vector tech icons (flat or grouped Tech Specs layout).
  - **Web Project OG Share Cards (`web-1..4-{theme}.svg`)**: iMessage / Safari Rich Link cards in 2-column vertical (`495×346`, compact `495×226` fallback) and full-width (`868×248`, compact `868×148` fallback) layouts with URL-first quick-add and automatic OG metadata/favicon scraping.
  - **Photo & Pure-CSS Carousel (`media-{theme}.svg`)**: Standalone photo or 2–4 slide pure-CSS `@keyframes` carousel with captions, local drag-and-drop zero-server compression + standalone SVG download, and automatic Full Width (`100%`) aspect-ratio height preservation via PNG/JPEG byte-header dimension extraction.
- **Redesigned Split-Pane Apple Bento Studio Web Builder**: Sticky true-scale live Bento canvas, height-aligned row packing (`packBentoRows`), left-aligned odd grid rows, bilingual EN/KO UX, and synchronized Workflow YAML & README snippets.

### Changed

- Defaulted Web Builder dual-store mode to `Unified (1 Card)` and simplified the UI selector to `Unified` / `Separate` (keeping Action-level `card_mode: 'both'` backward compatibility).
- Improved Open Source card title visual-width truncation (`…`) with SVG `<clipPath>` guards so long `owner/repo` names never overflow tiles.

## [1.3.0] - 2026-12-09

### Added

- **Unified Cross-Platform Single Card (`mobile-{theme}.svg`)**: Added `card_mode` (`separate` | `unified` | `both`), optional manual `pair_apps` (`6473753684=com.anthropic.claude`), and `unified_app_count` action output.
- **3-Tier Cross-Store Same-App Deduplication Engine (`src/services/unified/merger.ts`)**: Automatically merges the same app published on both Apple App Store and Google Play without double-counting via (Tier 0) explicit `pair_apps`, (Tier 1) 1:1 single-app fast path, and (Tier 2) collision-safe title normalization that strips subtitles (`:`, `-`, `|`, `by <dev>`) while preventing false merges (e.g. `YouTube` vs `YouTube Kids`).
- **Unified Adaptive Card Layouts**:
  - Single App Cross-Store Comparison Sheet (`App Store ★` | `Google Play ★` | `Category`) with per-store Cold-Start fallback (`iOS 17.0+` / `Android 8.0+`).
  - Two-App Unified Split with per-app compact platform labels (`iOS · Android`, `iOS`, `Android`).
  - Unified Portfolio Dock (`App Store · Google Play` header, compact `iOS · Android` ecosystem summary, strictly symmetrical metrics with Play-only downloads excluded).
- **Google Play Material Themes (`play-light`, `play-dark`)**: Added built-in Play Store Material light (`#01875f`) and dark (`#34a853`) themes across the renderer, Action, CLI, and Web Builder.
- **Web Builder Unified Mode & Sample Preset**: Added `Unified: Claude (iOS + Android)` preset, `Card Mode` selector (`Separate` / `Unified` / `Both`), live merged preview, `Pair Apps` input with validation, and automatic `mobile-{theme}.svg` Workflow YAML & README snippets.

### Changed

- Reused already-inlined Base64 PNG/JPEG `iconDataUri` entries in `inlineTopAppIcons` so `card_mode: 'both'` and `unified` avoid duplicate CDN fetches.

## [1.2.0] - 2026-12-09

### Added

- **Zero-server Google Play Store support (`playstore-{theme}.svg`)**: Added `play_developer` (numeric `dev?id=` or exact developer name `developer?id=`), `play_apps` (Android package IDs), `play_exclude_apps`, `play_country` (`gl`, single region — never summed across countries), `play_lang` (`hl`), opt-in `show_downloads` (default `false` for 100% symmetry with Apple App Store cards), and `play_app_count` action output.
- **Side-by-Side dual-store generation**: Providing both App Store and Google Play inputs in a single workflow generates both `appstore-{theme}.svg` and `playstore-{theme}.svg` into `target_branch` in one commit with isolated `fallback_on_error` protection.
- **Zero-dependency Google Play HTML parser & Safari-safe CDN icon inlining**: Uses `SoftwareApplication` JSON-LD as the primary stable source with graceful `AF_initDataCallback` enrichment (`"Varies with device"` normalization) and rewrites `play-lh.googleusercontent.com` icons to `=s200-rp` (PNG) / `=s200-rj` (JPEG) while strictly rejecting WebP.
- **Web Builder multi-store support (100% zero-server)**: Unified App Store + Google Play URL/package parser, Google Play sample presets, dual-card side-by-side live layout preview, CORS zero-server notice, `gl`/`hl` selectors, `show_downloads` switch, and automatic Play Store / dual-store Workflow YAML & README snippets.
- **Weekly Google Play Parser Canary CI**: Added `.github/workflows/playstore-canary.yml` to verify live Google Play parsing weekly.

## [1.1.0] - 2026-12-08

### Added

- Per-app storefront link resolution (`us`, `kr`, etc.) in the Web Builder: preserves pasted App Store URL countries per app, automatically falls back to `countriesFound` for regional apps, and adds a compact per-app store selector when 2+ storefronts and App Store chips are enabled.
- Native GitHub `<kbd>` button chips (`<br />` inside the card `<p>` block) for optional App Store app links across Markdown, `<picture>`, and Side-by-Side snippets, with matching Light/Dark live preview.

### Changed

- Lowered the Cold-Start rating display threshold from `5` to `3` reviews (`MIN_RATINGS_FOR_DISPLAY = 3`) so indie apps display ratings starting at 3 reviews while keeping `< 3` reviews protected with release/compatibility stats.
- Broadened generated workflow `on.push.paths` to `.github/workflows/*.yml` and `.github/workflows/*.yaml` so custom workflow filenames still auto-run on commit.
- Replaced personal handle examples in Web Builder placeholders/hints with standard open-source placeholders (`Your GitHub username`, `octocat/octocat`), added inline username validation + target profile repo verification link, and clarified **Run workflow** vs **Re-run all jobs** guidance.

## [1.0.0] - 2026-12-07

### Added

- Zero-server GitHub Action (`SeungJin051/appstore-readme-stats@v1`, Node 24) generating `495×195` Apple App Store portfolio SVG cards directly to a dedicated branch (`appstore-stats`) without touching `main` or removing unrelated files.
- Adaptive card layouts: Single App Product Sheet (`1` app), Two-App Split (`2` apps), and Portfolio Dock (`3+` apps, up to 6 icons + `+N` squircle badge) with Cold-Start defense for apps under 5 ratings.
- Multi-storefront lookup (up to 5 ISO-2 countries) with track deduplication, count-weighted rating aggregation, `artist_id` (`limit=200`) + `apps` hybrid merging, and `exclude_apps` filtering.
- Safari-safe Base64 PNG/JPEG Retina (`200×200`) icon inlining with strict magic-byte validation, WebP blocking, XML 1.0 sanitization, and grapheme-safe CJK/emoji truncation.
- Built-in themes: `auto` (OS dark-mode adaptive), `apple-light`, `apple-dark`, `github-dark`, and `transparent` (adaptive), driven by a single-source `ThemeDefinition` registry.
- Static Web Builder on GitHub Pages with App Store URL parsing, live JSONP preview, custom ISO storefront picker, client-side Base64 SVG download, and safe Workflow YAML / README snippet generators.
- Action hardening: `GIT_CONFIG_COUNT` HTTP Basic Auth without secrets in `.git/config` or `argv`, 5-layer secret masking, workspace-bounded `output_dir`, random `GITHUB_OUTPUT` delimiters, and non-fast-forward push retries.
