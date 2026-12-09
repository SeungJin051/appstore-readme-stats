# Changelog

All notable changes to `appstore-readme-stats` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
