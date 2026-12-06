# appstore-readme-stats

**Showcase your shipped Apple App Store portfolio directly on your GitHub profile README — zero external servers, zero `.p8` credentials, zero downtime.**

[English](README.md) · [한국어](README.ko.md) · [Interactive Builder (Playground)](https://seungjin051.github.io/appstore-readme-stats/) · [Contributing a Theme](CONTRIBUTING.md)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/demo-dock-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/demo-dock-light.svg" />
    <img alt="App Store Portfolio Dock Card Demo" src="./assets/demo-dock-light.svg" />
  </picture>
  &nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/demo-spotlight-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/demo-spotlight-light.svg" />
    <img alt="App Store Single App Card Demo" src="./assets/demo-spotlight-light.svg" />
  </picture>
</p>

---

## Why `appstore-readme-stats`?

Most commercial and indie iOS apps live in **private repositories** to protect source code and company NDAs — leaving your GitHub profile silent about the real apps you shipped.

`appstore-readme-stats` solves this as a **100% zero-server, zero-credential GitHub Action**:

- **Zero External Server & Permanent Free Hosting:** Runs inside your own GitHub repository and commits lightweight `495×195` SVG cards to a dedicated branch (`appstore-stats`). No third-party server outages and no rate-limit bottlenecks.
- **100% Public API — Never Asks for Sensitive Keys:** Uses Apple's public iTunes Lookup API only. You never upload an Apple ID, `.p8` private key, or sales/finance credentials.
- **Hybrid Multi-Account Merging (`artist_id` + `apps` + `exclude_apps`):** Combine apps from your personal developer account, university club, and company accounts into one unified portfolio card, and exclude legacy or test apps anytime.
- **Multi-Storefront Weighted Ratings:** Query up to 5 country storefronts (e.g. `kr,us,jp`) and restore fragmented global ratings via exact count-weighted averages without double-counting apps.
- **Smart Cold-Start Defense:** Indie and junior apps with `< 5` ratings never show `0.0 ★` or "Not enough ratings". The card automatically switches to engineering milestones (`Shipping Since`, `Latest v{version}`, `iOS {min}+`, `Platforms`).
- **Adaptive `495×195` Layouts:** Aligns side-by-side with `github-readme-stats` cards:
  - **Mode A — Spotlight (1–2 apps):** Detailed single-app showcase or 2-column mini bento.
  - **Mode B — Portfolio Dock (3+ apps):** Summary stats grid + Apple HIG continuous-curvature squircle dock (up to 6 icons + `+N more`).
- **GitHub Camo & Safari Safe:** App icons are fetched inside the Action and inlined as Base64 PNG/JPEG Data URIs (strictly blocking WebP, which Safari cannot decode inside standalone SVGs).

---

## Quick Start (2 Steps)

> Tip: Use the [Interactive Builder](https://seungjin051.github.io/appstore-readme-stats/) to paste your App Store URLs, preview your card live, and copy both snippets in one click.

### Step 1: Add the Workflow to Your Profile Repo

Create `.github/workflows/appstore-stats.yml` in your `<username>/<username>` repository:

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
      - uses: SeungJin051/appstore-readme-stats@v1
        with:
          # Use apps, artist_id, or both together
          apps: '362057947,284882215'
          countries: 'kr,us'
          themes: 'apple-light,github-dark'
          target_branch: 'appstore-stats'
```

Go to your repository's **Actions** tab → **Update App Store Stats** → **Run workflow** once to generate your cards immediately.

> **Branch safety:** `appstore-stats` is created as a clean dedicated branch so your `main` commit history stays untouched. If you point `target_branch` to an existing branch (such as `output` used by `Platane/snk`), all existing unrelated files on that branch are preserved and no-op runs skip creating empty commits.

### Step 2: Embed in Your `README.md`

#### Recommended — Auto Dark / Light Mode (`<picture>`)

Automatically matches your visitor's GitHub theme:

```html
<a href="https://github.com/SeungJin051/appstore-readme-stats">
  <picture>
    <source
      media="(prefers-color-scheme: dark)"
      srcset="
        https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-github-dark.svg
      "
    />
    <source
      media="(prefers-color-scheme: light)"
      srcset="
        https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg
      "
    />
    <img
      alt="App Store Developer Summary"
      src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg"
    />
  </picture>
</a>
```

#### Markdown (Single Theme)

```markdown
[![App Store Developer Summary](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

---

## Action Inputs

| Input               |  Required   |               Default                | Description                                                                                                                                                 |
| :------------------ | :---------: | :----------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `artist_id`         | Conditional |                 `''`                 | Apple developer ID (`apps.apple.com/.../developer/.../id<ID>`). Automatically collects all shipped apps. At least one of `artist_id` or `apps` is required. |
| `apps`              | Conditional |                 `''`                 | Comma-separated App Store `trackId`s (max 15). Merged and deduplicated when combined with `artist_id`.                                                      |
| `exclude_apps`      |  Optional   |                 `''`                 | Comma-separated App Store `trackId`s to exclude (useful for hiding legacy/test apps when using `artist_id`).                                                |
| `countries`         |  Optional   |                 `us`                 | Comma-separated ISO-2 storefront codes (max 5, e.g. `kr,us,jp`). First storefront takes priority for localized metadata.                                    |
| `themes`            |  Optional   |      `apple-light,github-dark`       | Comma-separated theme names to generate (`appstore-{theme}.svg`).                                                                                           |
| `title`             |  Optional   |                 Auto                 | Custom header title override (defaults to `{developerName} · App Store`).                                                                                   |
| `hide`              |  Optional   |                 `''`                 | Comma-separated metrics to hide: `ratings`, `reviews`, `genre`, `since`.                                                                                    |
| `output_dir`        |  Optional   |        `dist/appstore-stats`         | Local directory where generated SVGs are written.                                                                                                           |
| `target_branch`     |  Optional   |           `appstore-stats`           | Branch where generated SVGs are committed. Set to `''` to only write files locally.                                                                         |
| `commit_message`    |  Optional   | `chore: update App Store stats card` | Commit message for `target_branch`.                                                                                                                         |
| `token`             |  Optional   |        `${{ github.token }}`         | Token with `contents: write` permission for pushing to `target_branch`.                                                                                     |
| `fallback_on_error` |  Optional   |               `false`                | When `true`, writes a clean fallback status SVG instead of failing the job on lookup errors.                                                                |

---

## Built-in Themes

| Theme         | Background | Best For                                  |
| :------------ | :--------- | :---------------------------------------- |
| `apple-light` | `#FFFFFF`  | Light GitHub profiles                     |
| `apple-dark`  | `#272729`  | Apple dark tile surface (`#2997ff` links) |
| `github-dark` | `#0D1117`  | Seamless blend with GitHub Dark default   |
| `transparent` | `none`     | Custom backgrounds & light/dark profiles  |

Want to add `tokyonight`, `dracula`, `nord`, or your own palette? It's a **1-file PR** in [`src/themes/index.ts`](src/themes/index.ts) — see [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Notes & Troubleshooting

- **GitHub 60-day schedule pause:** GitHub automatically disables `schedule: cron` workflows in public repositories after 60 days of no repository activity. You can re-enable or trigger a run anytime from the **Actions** tab.
- **Regional apps (e.g. Korea-only):** Apple's Lookup API defaults to the `us` storefront. Always include your primary storefront (e.g. `countries: 'kr,us'`) if your app is not listed in the US store.
- **GitHub Camo image cache:** After updating your SVG, GitHub's Camo image proxy may take a short time to refresh. Appending `?v=2` to your `raw.githubusercontent.com` image URL immediately busts the cache.

---

## Local Development

```bash
pnpm install
pnpm dev           # Start static Playground locally
pnpm typecheck     # TypeScript strict check
pnpm test          # Run Vitest unit & bare-repo integration tests
pnpm lint          # ESLint check
pnpm build         # Bundle dist/index.js Action + build out/ Playground

# Generate cards locally via CLI
pnpm generate --apps=362057947 --countries=kr,us --themes=apple-light,github-dark
```

## License

[MIT](LICENSE) — App Store is a service mark of Apple Inc. This project is an independent open-source tool using Apple's public iTunes Lookup API.
