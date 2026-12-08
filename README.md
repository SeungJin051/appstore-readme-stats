<div align="center">
  <img src="./assets/logo.svg" width="72" alt="App Store Readme Stats" />
  <h1>App Store Readme Stats</h1>
  <p>Show your Apple App Store portfolio on your GitHub README via GitHub Actions.</p>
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
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-spotlight-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-spotlight-light.svg" /><img width="430" alt="Claude by Anthropic App Store card" src="./assets/demo-spotlight-light.svg" /></picture></a>
</p>

<p align="center">
  <sub><a href="https://apps.apple.com/us/developer/id281956209">Google</a> (<code>artist_id: 281956209</code>) · <a href="https://apps.apple.com/us/app/id6473753684">Claude by Anthropic</a> (<code>apps: 6473753684</code>)</sub>
</p>

Uses Apple's public iTunes Lookup API inside your own repository's GitHub Actions and commits `495×195` SVG cards to a separate branch (`appstore-stats`). No external server, no `.p8` key.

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
          # Use artist_id, apps, or both
          artist_id: '281956209'
          countries: 'us'
          themes: 'auto'
```

Where to find IDs:

- **Developer ID (`artist_id`)**: digits after `/id` in a developer URL (`apps.apple.com/us/developer/google/id`**`281956209`**)
- **App ID (`apps`)**: digits after `/id` in an app URL (`apps.apple.com/us/app/claude/id`**`6473753684`**)

### 2. Wait ~15s for the first run

Committing the workflow triggers it automatically (or click **Actions → Update App Store Stats → Run workflow** manually). After ~15s, `appstore-auto.svg` is written to the `appstore-stats` branch (`main` stays untouched).

### 3. Paste into your README

Replace `YOUR_USERNAME` with your GitHub handle:

```markdown
[![App Store Stats](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

Optional: add adaptive `<kbd>` App Store chips directly underneath (or link the card itself to `apps.apple.com/us/developer/id...` / `app/id...`):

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

| Input               | Default                              | Description                                                                       |
| :------------------ | :----------------------------------- | :-------------------------------------------------------------------------------- |
| `artist_id`         | `''`                                 | Developer ID to fetch all shipped apps (`artist_id` or `apps` required)           |
| `apps`              | `''`                                 | Comma-separated app IDs (max 15); merged and deduplicated with `artist_id`        |
| `exclude_apps`      | `''`                                 | Comma-separated app IDs to exclude from `artist_id` (max 50)                      |
| `countries`         | `us`                                 | Up to 5 ISO-2 storefronts (e.g. `kr,us,jp`); first sets title locale, ratings sum |
| `themes`            | `auto`                               | Comma-separated themes (`appstore-{theme}.svg`)                                   |
| `title`             | Auto                                 | Custom card header title                                                          |
| `hide`              | `''`                                 | Metrics to hide: `ratings`, `reviews`, `genre`, `since`                           |
| `target_branch`     | `appstore-stats`                     | Branch to commit SVGs to (keeps other files; set `''` to skip push)               |
| `output_dir`        | `dist/appstore-stats`                | Local output directory inside the workspace                                       |
| `commit_message`    | `chore: update App Store stats card` | Commit message on `target_branch`                                                 |
| `token`             | `${{ github.token }}`                | GitHub token with `contents: write`                                               |
| `fallback_on_error` | `false`                              | Write a status SVG instead of failing the job on lookup errors                    |

Outputs exposed to downstream workflow steps: `files` (newline-separated paths of generated SVGs) and `app_count` (total unique apps aggregated).

<details>
<summary>More workflow examples</summary>

**Personal account + extra apps (with exclusions):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '1668000336'
    apps: '6473753684'
    exclude_apps: '999888777'
    countries: 'us,kr'
    title: 'Your Name'
```

**Multi-country ratings (up to 5 storefronts):**

```yaml
- uses: SeungJin051/appstore-readme-stats@v1
  with:
    artist_id: '281956209'
    countries: 'us,kr,jp,gb,de'
```

</details>

## Demos & Themes

Layout adapts automatically by app count: **1 app** renders the product sheet, **2 apps** render a 2-column split, and **3+ apps** render the icon dock (up to 6 icons + `+N`). Apps with fewer than 3 reviews show `Shipping Since` and `Latest v{version}` instead of `0.0 ★`.

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-two-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-two-light.svg" /><img width="430" alt="Perplexity AI two-app split card" src="./assets/demo-two-light.svg" /></picture></a>
  <br />
  <sub>Two-App Split (<code>artist_id: 1668000336</code>): <a href="https://apps.apple.com/us/app/id1668000334">Perplexity</a> · <a href="https://apps.apple.com/us/app/id6748622471">Comet</a></sub>
</p>

Default `themes: 'auto'` switches between `apple-light` and `github-dark` inside one SVG, and `transparent` adapts its text colors to your OS light/dark theme with no card fill. Built-in themes:

<!-- prettier-ignore -->
<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-spotlight-light.svg" alt="apple-light theme" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-theme-apple-dark.svg" alt="apple-dark theme" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><img width="430" src="./assets/demo-spotlight-dark.svg" alt="github-dark theme" /></a>
  <a href="https://seungjin051.github.io/appstore-readme-stats/"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/demo-theme-transparent-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./assets/demo-theme-transparent.svg" /><img width="430" src="./assets/demo-theme-transparent.svg" alt="transparent theme" /></picture></a>
</p>

<p align="center">
  <sub><code>apple-light</code> · <code>apple-dark</code> · <code>github-dark</code> · <code>transparent</code></sub>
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
  <!-- Place a second 495x195 card here with width="430" -->
</p>
```

</details>

## Troubleshooting & FAQ

- **Why are download counts not shown?**: Apple's public iTunes Lookup API does not expose download/install numbers; those require private App Store Connect API `.p8` credentials. `appstore-readme-stats` intentionally stays zero-secret and public-API-only in v1.
- **Broken image**: Check that the `YOUR_USERNAME/YOUR_USERNAME` handle in the URL has no typo (a wrong handle returns 404), the workflow ran once (creating the `appstore-stats` branch), your profile repo is **Public**, and the SVG filename matches `themes:`.
- **`403 Permission denied`**: Enable **Read and write permissions** in `Settings → Actions → General → Workflow permissions`.
- **App not found**: Lookup defaults to `us`. For regional apps, include your storefront (e.g. `countries: 'kr,us'`).
- **Old data / cached image / paused cron**: After editing the workflow YAML, commit it or click **Run workflow** on `main` (avoid **Re-run all jobs** on an old run, which re-runs the old commit). Append `?v=2` to the image URL to bypass GitHub's image cache. GitHub pauses `cron` after 60 days of inactivity; re-enable it in the **Actions** tab.

## Development

```bash
pnpm install
pnpm dev       # Web Builder
pnpm test      # Unit & integration tests
pnpm generate --artist-id=281956209 --countries=us --themes=auto
```

---

<sub>[MIT License](LICENSE) · Apple and App Store are trademarks of Apple Inc., registered in the U.S. and other countries. This project is not affiliated with or endorsed by Apple Inc.</sub>
