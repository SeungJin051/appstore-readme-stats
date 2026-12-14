<div align="center">
  <img src="./assets/logo.svg" width="72" alt="App Store Readme Stats" />
  <h1>App Store Readme Stats</h1>
  <p>Zero-server Apple-styled GitHub README Kit — App Store &amp; Google Play cards, GitHub Stats, Liquid Glass Tech Stack, Web Project OG cards, and Photo/Carousel via GitHub Actions.</p>
</div>

<!-- prettier-ignore -->
<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/SeungJin051/appstore-readme-stats/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/SeungJin051/appstore-readme-stats?color=0066cc" /></a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues"><img alt="Issues" src="https://img.shields.io/github/issues/SeungJin051/appstore-readme-stats?color=0066cc" /></a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats/pulls"><img alt="Pull Requests" src="https://img.shields.io/github/issues-pr/SeungJin051/appstore-readme-stats?color=0066cc" /></a>
</p>

<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/">Web Builder</a>
  ·
  <a href="#apple-bento-readme-kit">Bento Kit</a>
  ·
  <a href="#demos--themes">Demos</a>
  ·
  <a href="#usage">Usage</a>
  ·
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues/new?template=bug-report.yml">Report Bug</a>
  ·
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues/new?template=new-theme.yml">Request Theme</a>
  ·
  <a href="README.ko.md">한국어</a>
</p>

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-dock-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-dock-light.svg" /><img width="430" alt="Google App Store portfolio card" src="./assets/demo-dock-light.svg" /></picture></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-unified-spotlight-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-unified-spotlight-light.svg" /><img width="430" alt="Claude Unified App Store and Google Play card" src="./assets/demo-unified-spotlight-light.svg" /></picture></a>
</p>

<p align="center">
  <sub>Portfolio Dock (<code>artist_id: 281956209</code>): <a href="https://apps.apple.com/us/developer/id281956209">Google</a> · Unified Cross-Platform (<code>card_mode: unified</code>): <a href="https://apps.apple.com/us/app/id6473753684">Claude iOS</a> + <a href="https://play.google.com/store/apps/details?id=com.anthropic.claude">Android</a></sub>
</p>

Runs 100% **zero-server** inside your own repository's GitHub Actions — committing static SVG cards (`header`, `github`, `stack`, `web-1..4`, `media`, `appstore`, `playstore`, `mobile`) to a dedicated branch (`appstore-stats`). No hosted backend, no `503` downtime, no `.p8` key, no Play Console credentials.

## Apple Bento README Kit

Built for **all developers** — mix and match Apple-styled modules with or without mobile store cards:

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-header-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-header-light.svg" /><img width="868" alt="Apple Editorial Profile Header" src="./assets/demo-header-light.svg" /></picture></a>
  <br />
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-github-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-github-light.svg" /><img width="430" alt="Zero-Server GitHub Stats" src="./assets/demo-github-light.svg" /></picture></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-oss-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-oss-light.svg" /><img width="430" alt="Open Source Contributions Card" src="./assets/demo-oss-light.svg" /></picture></a>
  <br />
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-stack-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-stack-light.svg" /><img width="430" alt="Liquid Glass Tech Stack" src="./assets/demo-stack-light.svg" /></picture></a>
  <br />
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-web-wide-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-web-wide-light.svg" /><img width="868" alt="Apple-style Web Project OG Share Card" src="./assets/demo-web-wide-light.svg" /></picture></a>
  <br />
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-media-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-media-light.svg" /><img width="868" alt="Apple-style Photo and CSS Carousel Card" src="./assets/demo-media-light.svg" /></picture></a>
</p>

- **Profile Header (`header-{theme}.svg`, `868×136`)**: Editorial Apple typography aligned cleanly above two `430px` Bento cards, with optional Base64 squircle GitHub avatar.
- **Zero-Server GitHub Stats (`github-{theme}.svg`, `495×195`)**: GraphQL + REST fallback replacement for hosted stats cards — no Vercel `503` outages or shared rate limits.
- **Open Source Contributions (`oss-{theme}.svg`, `495×195`)**: Automatically showcases external public repositories where you have merged PRs, with Base64 Apple squircle org avatars, star counts, and merged PR totals (`oss_contributions: 'true'`).
- **Liquid Glass Tech Stack (`stack-{theme}.svg`, `495×195`)**: Brand-colored inline SVG stack logos inside Apple Liquid Glass pills (grouped rows or flat grid).
- **Web Project OG Share Cards (`web-1..4-{theme}.svg`)**: Paste website URLs to auto-fetch `og:image`, `apple-touch-icon`, title, and description into individual clickable Apple link preview cards — vertical `card` (`495×346`) or full-width `wide` (`868×248`), with compact auto-fallback (`868×148` / `495×226`) when no OG image exists.
- **Photo & CSS Carousel (`media-{theme}.svg`)**: 1 photo for a framed standalone card (`card` `495×310` or `wide` `868×380`), or 2–4 photos for a pure-CSS crossfade README carousel with synced captions underneath.

## Demos & Themes

Layout adapts automatically by app count: **1 app** renders the product sheet (or cross-store comparison sheet in `unified` mode), **2 apps** render a 2-column split, and **3+ apps** render the icon dock (up to 6 icons + `+N`). Apps with fewer than 3 reviews show `Shipping Since` and `Latest v{version}` instead of `0.0 ★`.

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-two-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-two-light.svg" /><img width="430" alt="Perplexity AI two-app split card" src="./assets/demo-two-light.svg" /></picture></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-play-spotlight-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-play-spotlight-light.svg" /><img width="430" alt="Claude Google Play Store card" src="./assets/demo-play-spotlight-light.svg" /></picture></a>
  <br />
  <sub>Two-App Split (<code>artist_id: 1668000336</code>): <a href="https://apps.apple.com/us/app/id1668000334">Perplexity</a> · <a href="https://apps.apple.com/us/app/id6748622471">Comet</a> · Google Play (<code>play_apps: com.anthropic.claude</code>): <a href="https://play.google.com/store/apps/details?id=com.anthropic.claude">Claude</a></sub>
</p>

Default `themes: 'auto'` switches between `apple-light` and `github-dark` inside one SVG, and `transparent` adapts its text colors to your OS light/dark theme with no card fill. Built-in themes:

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-spotlight-light.svg" alt="apple-light theme" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-theme-apple-dark.svg" alt="apple-dark theme" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-spotlight-dark.svg" alt="github-dark theme" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-theme-play-light.svg" alt="play-light theme" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-theme-play-dark.svg" alt="play-dark theme" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-theme-transparent-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-theme-transparent.svg" /><img width="430" src="./assets/demo-theme-transparent.svg" alt="transparent theme" /></picture></a>
</p>

<p align="center">
  <sub><code>apple-light</code> · <code>apple-dark</code> · <code>github-dark</code> · <code>play-light</code> · <code>play-dark</code> · <code>transparent</code></sub>
</p>

To add a theme, edit [`src/themes/index.ts`](src/themes/index.ts) and rebuild `dist/index.js` (see [CONTRIBUTING.md](CONTRIBUTING.md)).

<details>
<summary>Sync with GitHub's theme setting (<code>&lt;picture&gt;</code>)</summary>

If your GitHub theme differs from your OS theme, set `themes: 'apple-light,github-dark'` in the workflow and use:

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
<summary>Quick tip: align cards side-by-side (495×195)</summary>

<!-- prettier-ignore -->
```html
<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img width="430" alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg" /></a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img width="430" alt="Google Play Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/playstore-auto.svg" /></a>
</p>
```

</details>

## Usage

> [!TIP]
> You can preview your card and generate setup snippets in the [Web Builder](https://seungjin051.github.io/appstore-readme-stats/).

### 1. Add the workflow

In your **public** profile repo (`<YOUR_USERNAME>/<YOUR_USERNAME>`), create `.github/workflows/appstore-stats.yml`:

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
          # App Store (use artist_id, apps, or both)
          artist_id: '281956209'
          countries: 'us'
          # Optional Google Play Store (use play_developer, play_apps, or both)
          # play_developer: '5700313618786177705'
          # play_apps: 'com.anthropic.claude'
          # play_country: 'us'
          # card_mode: 'unified' # 'separate' (default), 'unified' (mobile-*.svg), or 'both'
          themes: 'auto'
```

Where to find IDs:

- **App Store Developer (`artist_id`)**: digits after `/id` in a developer URL (`apps.apple.com/us/developer/google/id`**`281956209`**)
- **App Store App (`apps`)**: digits after `/id` in an app URL (`apps.apple.com/us/app/claude/id`**`6473753684`**)
- **Google Play Developer (`play_developer`)**: numeric `id` (`play.google.com/store/apps/dev?id=`**`5700313618786177705`**) or exact name (`.../developer?id=`**`PerplexityAI`**)
- **Google Play App (`play_apps`)**: package name after `?id=` (`play.google.com/store/apps/details?id=`**`com.anthropic.claude`**)

### 2. Wait ~15s for the first run

Committing the workflow triggers it automatically (or click **Actions → Update App Store Stats → Run workflow** manually). After ~15s, `appstore-auto.svg`, `playstore-auto.svg`, and/or `mobile-auto.svg` are written to the `appstore-stats` branch (`main` stays untouched).

### 3. Paste into your README

Replace `YOUR_USERNAME` with your GitHub handle:

```markdown
[![App Store Stats](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

- **Google Play only**: reference `playstore-auto.svg`.
- **Unified Cross-Platform (1 card)**: set `card_mode: 'unified'` and reference `mobile-auto.svg` (automatically merges and deduplicates apps published on both App Store & Google Play).
- **App Store + Google Play side-by-side (2 cards)**: keep default `card_mode: 'separate'` (or `'both'`) and place both symmetrical `495×195` cards side-by-side:

<!-- prettier-ignore -->
```html
<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img width="430" alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg" /></a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img width="430" alt="Google Play Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/playstore-auto.svg" /></a>
</p>
```

Optional: add adaptive `<kbd>` store chips directly underneath (or link the card itself to `apps.apple.com/...` / `play.google.com/...`):

<!-- prettier-ignore -->
```html
<p>
  <a href="https://github.com/SeungJin051/appstore-readme-stats"><img alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg" /></a>
  <br />
  <a href="https://apps.apple.com/us/app/id1668000334"><kbd>&ensp;Perplexity ↗&ensp;</kbd></a>
  <a href="https://apps.apple.com/us/app/id6748622471"><kbd>&ensp;Comet ↗&ensp;</kbd></a>
</p>
```

## Options

| Input                    | Default                              | Description                                                                                                                            |
| :----------------------- | :----------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------- |
| `artist_id`              | `''`                                 | App Store developer ID to fetch all shipped iOS/macOS apps                                                                             |
| `apps`                   | `''`                                 | Comma-separated App Store trackIds (max 15); merged and deduplicated with `artist_id`                                                  |
| `exclude_apps`           | `''`                                 | Comma-separated App Store trackIds to exclude from `artist_id` (max 50)                                                                |
| `countries`              | `us`                                 | Up to 5 ISO-2 App Store storefronts (e.g. `kr,us,jp`); first sets locale, ratings sum                                                  |
| `play_developer`         | `''`                                 | Google Play developer numeric ID (`dev?id=`) or exact name (`developer?id=`)                                                           |
| `play_apps`              | `''`                                 | Comma-separated Google Play package names (e.g. `com.anthropic.claude`, max 15)                                                        |
| `play_exclude_apps`      | `''`                                 | Comma-separated Google Play package names to exclude from `play_developer` (max 50)                                                    |
| `play_country`           | `us`                                 | Single ISO-2 Google Play country `gl` (Play metrics are global and never summed)                                                       |
| `play_lang`              | `en`                                 | Google Play display language `hl` (e.g. `en`, `ko`, `ja`)                                                                              |
| `show_downloads`         | `false`                              | Show Google Play download counts (`50M+`) on standalone Play cards (`false` = symmetrical)                                             |
| `card_mode`              | `separate`                           | Dual-store mode: `separate` (`appstore`+`playstore`), `unified` (`mobile-*.svg`), or `both`                                            |
| `pair_apps`              | `''`                                 | Manual cross-store app pairings for `unified` mode (e.g. `6473753684=com.anthropic.claude`)                                            |
| `profile_name`           | `''`                                 | Display name for the Apple Editorial Profile Header card (`header-{theme}.svg`, `868×136`)                                             |
| `profile_role`           | `''`                                 | Role/headline shown above your name on the Profile Header card                                                                         |
| `profile_bio`            | `''`                                 | Short one-line bio shown below your name on the Profile Header card                                                                    |
| `profile_status`         | `''`                                 | Optional location or subtle right-aligned note on the Profile Header card (e.g. `Seoul, KR`)                                           |
| `profile_avatar`         | `false`                              | Inlines your GitHub avatar as a Base64 Apple squircle on the Profile Header card                                                       |
| `github_username`        | `''`                                 | GitHub handle for the zero-server Apple GitHub Stats card (`github-{theme}.svg`, `495×195`)                                            |
| `github_include_private` | `false`                              | Include restricted private contribution counts on the GitHub Stats card                                                                |
| `github_title`           | Auto                                 | Optional custom title for the GitHub Stats card                                                                                        |
| `github_hide`            | `''`                                 | GitHub Stats metrics to hide: `stars`, `commits`, `prs`, `issues`, `repos`, `languages`                                                |
| `tech_stack`             | `''`                                 | Comma-separated or grouped (`Mobile: Swift, Kotlin \| Web: React`) tech stack for Liquid Glass badges (`stack-{theme}.svg`)            |
| `stack_title`            | `Tech Stack`                         | Optional custom title for the Tech Stack card                                                                                          |
| `stack_subtitle`         | Auto                                 | Optional right-aligned subtitle for the Tech Stack card                                                                                |
| `web_projects`           | `''`                                 | 1–4 website URLs (newline or `\|` separated) for Apple OG share cards (`web-1..4-{theme}.svg`); supports `url :: Title :: Desc :: Img` |
| `web_layout`             | `card`                               | Web Project OG layout: `card` (`495×346` vertical 2-col) or `wide` (`868×248` full width; compact auto-fallback when no OG image)      |
| `media_items`            | `''`                                 | 1–4 photo slides (`url_or_path :: Title :: Description`) for standalone photo or CSS auto-carousel (`media-{theme}.svg`)               |
| `media_title`            | `''`                                 | Accessible title for the Photo / Carousel card                                                                                         |
| `media_layout`           | `card`                               | Photo / Carousel width: `card` (`495×310`, 2-column Bento) or `wide` (`868×380`, 100% full width)                                      |
| `media_interval`         | `4`                                  | Seconds per slide for CSS auto-carousel when 2–4 `media_items` are provided (`2`–`15`)                                                 |
| `themes`                 | `auto`                               | Comma-separated themes (`auto`, `apple-light`, `apple-dark`, `github-dark`, `play-light`, `play-dark`, `transparent`)                  |
| `title`                  | Auto                                 | Custom store card header title                                                                                                         |
| `hide`                   | `''`                                 | Store metrics to hide: `ratings`, `reviews`, `genre`, `since`                                                                          |
| `target_branch`          | `appstore-stats`                     | Branch to commit SVGs to (keeps other files; set `''` to skip push)                                                                    |
| `output_dir`             | `dist/appstore-stats`                | Local output directory inside the workspace                                                                                            |
| `commit_message`         | `chore: update App Store stats card` | Commit message on `target_branch`                                                                                                      |
| `token`                  | `${{ github.token }}`                | GitHub token with `contents: write` (also used for GitHub GraphQL stats)                                                               |
| `fallback_on_error`      | `false`                              | Write a status SVG instead of failing the job on lookup errors                                                                         |

Provide at least one card module input (`artist_id` / `apps`, `play_developer` / `play_apps`, `github_username`, `profile_name` / `profile_role` / `profile_bio`, `tech_stack`, `web_projects`, or `media_items`).

Outputs exposed to downstream workflow steps: `files` (newline-separated paths of generated SVGs), `generated_cards` (comma-separated module names such as `header,github,stack,web,media,appstore`), `app_count` (total unique apps aggregated — deduplicated count in `unified` mode), `play_app_count` (unique Google Play apps aggregated), and `unified_app_count` (deduplicated cross-platform app count when `unified` / `both` is enabled).

<details>
<summary>More workflow examples</summary>

**All-in-One Apple Bento README Kit (Works for any developer — no mobile apps required):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    profile_name: 'Alex Kim'
    profile_role: 'Full-Stack & Mobile Engineer'
    profile_bio: 'Building native iOS apps and zero-server open-source developer tools.'
    profile_status: 'Seoul, KR'
    github_username: 'YOUR_USERNAME'
    tech_stack: 'Mobile: Swift, SwiftUI, Kotlin | Web: TypeScript, React | Cloud: Docker, AWS'
    web_projects: |
      https://canvas.studio
      https://pulse.metrics.dev
    web_layout: 'card'
    themes: 'auto'
```

**Unified Cross-Platform Single Card (`mobile-auto.svg` with automatic deduplication):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '1668000336'
    countries: 'us,kr'
    play_developer: 'PerplexityAI'
    play_country: 'us'
    card_mode: 'unified'
    # Optional: only needed if app names differ completely across stores
    # pair_apps: '6473753684=com.anthropic.claude'
    themes: 'auto'
```

**Google Play Store only (with optional download counts):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    play_developer: 'PerplexityAI'
    play_country: 'us'
    show_downloads: 'true'
    themes: 'play-light,play-dark'
```

**Cross-platform App Store + Google Play (Side-by-Side dual cards or all 3 with `both`):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '1668000336'
    countries: 'us,kr'
    play_developer: 'PerplexityAI'
    play_country: 'us'
    card_mode: 'both'
    themes: 'auto'
```

**Personal App Store account + extra apps (with exclusions):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '1668000336'
    apps: '6473753684'
    exclude_apps: '999888777'
    countries: 'us,kr'
    title: 'Your Name'
```

</details>

## Troubleshooting & FAQ

- **How does `card_mode: 'unified'` prevent duplicate counting of the same app?**: It runs a 3-tier deduplication pipeline: (0) explicit `pair_apps` mappings (`6473753684=com.anthropic.claude`), (1) automatic 1:1 pairing when each store has 1 app, and (2) collision-safe title normalization that strips subtitles (`:`, `-`, `|`, `by <dev>`) while avoiding false merges (e.g. `YouTube` vs `YouTube Kids`). Merged apps keep count-weighted ratings and combined `iOS · Android` platform tags.
- **Why are download counts not shown by default?**: Apple's public iTunes Lookup API does not expose download counts (those require private `.p8` credentials). To keep App Store, Google Play, and Unified cards 100% symmetrical, Google Play download counts are off by default (`show_downloads: 'false'`), and you can opt in with `show_downloads: 'true'` on standalone Google Play cards.
- **Why doesn't the Web Builder fetch live Google Play numbers?**: `play.google.com` blocks browser CORS and does not support JSONP. To stay 100% zero-server, the Web Builder previews your layout and generates exact YAML/README snippets, while GitHub Actions fetches real Google Play stats automatically on run.
- **Broken image**: Check that the `YOUR_USERNAME/YOUR_USERNAME` handle in the URL has no typo (a wrong handle returns 404), the workflow ran once (creating the `appstore-stats` branch), your profile repo is **Public**, and the SVG filename (`appstore-*.svg` / `playstore-*.svg` / `mobile-*.svg`) matches `themes:` and `card_mode:`.
- **`403 Permission denied`**: Enable **Read and write permissions** in `Settings → Actions → General → Workflow permissions`.
- **App not found**: App Store defaults to `us` (set `countries: 'kr,us'` for regional apps). Google Play defaults to `play_country: 'us'` (verify exact package ID or developer ID/name).
- **Old data / cached image / paused cron**: After editing the workflow YAML, commit it or click **Run workflow** on `main` (avoid **Re-run all jobs** on an old run, which re-runs the old commit). Append `?v=2` to the image URL to bypass GitHub's image cache. GitHub pauses `cron` after 60 days of inactivity; re-enable it in the **Actions** tab.

## Development

```bash
pnpm install
pnpm dev       # Web Builder
pnpm test      # Unit & integration tests
pnpm generate --artist-id=281956209 --countries=us --themes=auto
pnpm generate --apps=6473753684 --play-apps=com.anthropic.claude --card-mode=unified --themes=auto
```

---

<sub>[MIT License](LICENSE) · Apple and App Store are trademarks of Apple Inc. Google Play and the Google Play logo are trademarks of Google LLC. This project is not affiliated with or endorsed by Apple Inc. or Google LLC.</sub>
