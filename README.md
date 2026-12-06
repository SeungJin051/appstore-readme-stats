<div align="center">
  <img src="./assets/logo.svg" width="72" alt="App Store Readme Stats" />
  <h1>App Store Readme Stats</h1>
  <p>Show your Apple App Store portfolio on your GitHub README via GitHub Actions.</p>
</div>

<p align="center">
  <a href="https://github.com/SeungJin051/appstore-readme-stats/actions/workflows/ci.yml">
    <img alt="CI" src="https://github.com/SeungJin051/appstore-readme-stats/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="LICENSE">
    <img alt="License" src="https://img.shields.io/github/license/SeungJin051/appstore-readme-stats?color=0066cc" />
  </a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues">
    <img alt="Issues" src="https://img.shields.io/github/issues/SeungJin051/appstore-readme-stats?color=0066cc" />
  </a>
  <a href="https://github.com/SeungJin051/appstore-readme-stats/pulls">
    <img alt="Pull Requests" src="https://img.shields.io/github/issues-pr/SeungJin051/appstore-readme-stats?color=0066cc" />
  </a>
</p>

<p align="center">
  <a href="https://seungjin051.github.io/appstore-readme-stats/">Web Builder</a>
  ·
  <a href="#usage">Usage</a>
  ·
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues/new?template=bug-report.yml">Report Bug</a>
  ·
  <a href="https://github.com/SeungJin051/appstore-readme-stats/issues/new?template=new-theme.yml">Request Theme</a>
  ·
  <a href="README.ko.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/demo-dock-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/demo-dock-light.svg" />
    <img alt="Portfolio card demo" src="./assets/demo-dock-light.svg" />
  </picture>
  &nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/demo-spotlight-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/demo-spotlight-light.svg" />
    <img alt="Single app card demo" src="./assets/demo-spotlight-light.svg" />
  </picture>
</p>

Uses Apple's public iTunes Lookup API inside your own repository's GitHub Actions and commits `495×195` SVG cards to a separate branch (`appstore-stats`). No external server, no `.p8` key.

## Usage

> [!TIP]
> Want a live preview and pre-filled setup links? Use the [Web Builder](https://seungjin051.github.io/appstore-readme-stats/).

### 1. Add the workflow

In your **public** profile repo (`<YOUR_USERNAME>/<YOUR_USERNAME>`), create `.github/workflows/appstore-stats.yml`:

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
          # Use apps, artist_id, or both
          apps: '6473753684,6448311069,333903271'
          countries: 'us,kr'
          themes: 'auto'
```

Where to find IDs:

- **App ID (`apps`)**: digits after `/id` in an app URL (`apps.apple.com/us/app/claude/id`**`6473753684`**)
- **Developer ID (`artist_id`)**: digits after `/id` in a developer URL (`apps.apple.com/kr/developer/.../id`**`362057950`**)

### 2. Run it once

Open **Actions → Update App Store Stats → Run workflow**. After ~15s, `appstore-auto.svg` is written to the `appstore-stats` branch (`main` stays untouched).

### 3. Paste into your README

Replace `YOUR_USERNAME` with your GitHub handle:

```markdown
[![App Store Stats](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

## Options

| Input               | Default                              | Description                                                                       |
| :------------------ | :----------------------------------- | :-------------------------------------------------------------------------------- |
| `artist_id`         | `''`                                 | Developer ID to fetch all shipped apps (`artist_id` or `apps` required)           |
| `apps`              | `''`                                 | Comma-separated app IDs (max 15); merged and deduplicated with `artist_id`        |
| `exclude_apps`      | `''`                                 | Comma-separated app IDs to exclude from `artist_id`                               |
| `countries`         | `us`                                 | Up to 5 ISO-2 storefronts (e.g. `kr,us,jp`); first sets title locale, ratings sum |
| `themes`            | `auto`                               | Comma-separated themes (`appstore-{theme}.svg`)                                   |
| `title`             | Auto                                 | Custom card header title                                                          |
| `hide`              | `''`                                 | Metrics to hide: `ratings`, `reviews`, `genre`, `since`                           |
| `target_branch`     | `appstore-stats`                     | Branch to commit SVGs to (keeps other files; set `''` to skip push)               |
| `output_dir`        | `dist/appstore-stats`                | Local output directory                                                            |
| `commit_message`    | `chore: update App Store stats card` | Commit message on `target_branch`                                                 |
| `token`             | `${{ github.token }}`                | GitHub token with `contents: write`                                               |
| `fallback_on_error` | `false`                              | Write a status SVG instead of failing the job on lookup errors                    |

> [!NOTE]
> Layout adapts automatically: 1–2 apps render the detail sheet, 3+ apps render the icon dock (up to 6 icons + `+N`). Apps with fewer than 5 reviews show `Shipping Since` and `Latest v{version}` instead of `0.0 ★`.

<details>
<summary>More workflow examples</summary>

**Personal account + company apps (with exclusions):**

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    artist_id: '123456789'
    apps: '6473753684,333903271'
    exclude_apps: '999888777'
    countries: 'kr,us'
    title: 'Your Name'
```

**Multi-country ratings (up to 5 storefronts):**

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    artist_id: '123456789'
    countries: 'kr,us,jp,gb,de'
```

</details>

## Themes

| Theme         | Background            | Notes                                  |
| :------------ | :-------------------- | :------------------------------------- |
| `auto`        | `#FFFFFF` ↔ `#0D1117` | Default; single SVG following OS theme |
| `apple-light` | `#FFFFFF`             | Light card                             |
| `apple-dark`  | `#272729`             | Apple dark surface                     |
| `github-dark` | `#0D1117`             | Matches GitHub dark background         |
| `transparent` | `none`                | Transparent background                 |

To add a theme, edit [`src/themes/index.ts`](src/themes/index.ts) (see [CONTRIBUTING.md](CONTRIBUTING.md)).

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
  <a href="https://github.com/SeungJin051/appstore-readme-stats">
    <img width="49%" valign="top" alt="App Store Stats" src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg" />
  </a>
  <!-- Place a second 495x195 card here with width="49%" valign="top" -->
</p>
```

</details>

## Troubleshooting

- **Broken image**: Check that the workflow ran once (creating the `appstore-stats` branch), your profile repo is **Public**, and the SVG filename matches `themes:`.
- **`403 Permission denied`**: Enable **Read and write permissions** in `Settings → Actions → General → Workflow permissions`.
- **App not found**: Lookup defaults to `us`. For regional apps, include your storefront (e.g. `countries: 'kr,us'`).
- **Cached image / paused cron**: Append `?v=2` to the image URL to bypass GitHub's image cache. GitHub pauses `cron` after 60 days of inactivity; re-enable it in the **Actions** tab.

## Development

```bash
pnpm install
pnpm dev       # Web Builder
pnpm test      # Unit & integration tests
pnpm generate --apps=6473753684 --countries=us,kr --themes=auto
```

[MIT](LICENSE)
