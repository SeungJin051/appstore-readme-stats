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
  - **Mode A (1–2 apps):** Single App Store product sheet or 2-column hairline split.
  - **Mode B (3+ apps):** Summary spec strip + floating Apple HIG squircle dock (up to 6 icons + `+N`).
- **GitHub Camo & Safari Safe:** App icons are fetched inside the Action and inlined as Base64 PNG/JPEG Data URIs (strictly blocking WebP, which Safari cannot decode inside standalone SVGs).

---

## Quick Start (3 Steps)

> **Fastest path:** Open the [Interactive Builder](https://seungjin051.github.io/appstore-readme-stats/), paste your App Store links, enter your exact GitHub username, and use the 1-click GitHub deep links to create the workflow and README in ~30 seconds.

### Before You Start

1. Make sure you have a **Public** GitHub profile repository matching your exact username (for example, `SeungJin051/SeungJin051`).
   > Private profile repositories block `raw.githubusercontent.com` images in READMEs.
2. Find your App Store ID(s):
   - **App ID (`apps`):** Copy your App Store share link — the digits after `/id` are your app ID.
     Example: `https://apps.apple.com/us/app/claude-by-anthropic/id`**`6473753684`** → `6473753684`
   - **Developer ID (`artist_id`):** Open any of your apps on the App Store, click your developer name, and copy the digits after `/id`.
     Example: `https://apps.apple.com/kr/developer/kakao-corp/id`**`362057950`** → `362057950`

### Step 1: Create the Workflow File

In your profile repository (`<YOUR_USERNAME>/<YOUR_USERNAME>`), click **Add file → Create new file**, type **`.github/workflows/appstore-stats.yml`** as the filename (GitHub creates the folders automatically when you type `/`), and paste:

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
          # Use apps, artist_id, or both together
          apps: '6473753684,6448311069,333903271'
          countries: 'us,kr'
          themes: 'auto'
          target_branch: 'appstore-stats'
```

Commit directly to `main`.

### Step 2: Run the Workflow Once (Required for First Generation)

Scheduled workflows only run at midnight UTC, so trigger it once manually right away:

1. Open your profile repository's **Actions** tab.
2. Click **Update App Store Stats** in the left sidebar.
3. Click **Run workflow → Run workflow**.
4. Wait ~15 seconds for the green check. Your new `appstore-stats` branch now contains `appstore-auto.svg` (your `main` commit history stays completely clean).

> **If the job fails with `403 Permission denied`:** Go to **Settings → Actions → General → Workflow permissions**, select **Read and write permissions**, save, and re-run the workflow.

### Step 3: Embed in Your Profile `README.md`

Replace **`YOUR_USERNAME`** below with your **exact** GitHub handle (e.g. `SeungJin051`).

#### Default — 1-Line Markdown (`appstore-auto.svg`, Automatic OS Dark / Light)

```markdown
[![App Store Developer Summary](https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-auto.svg)](https://github.com/SeungJin051/appstore-readme-stats)
```

#### Optional — GitHub Theme Sync (`<picture>`)

If your GitHub theme setting differs from your OS theme (e.g. macOS Dark + GitHub Light), set `themes: 'apple-light,github-dark'` in Step 1 and embed:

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

---

## Copy-Paste Recipes

<details>
<summary><strong>1. Single Early / Indie App (Korea Storefront + Cold-Start Defense)</strong></summary>

Apps with fewer than 5 reviews automatically display `Shipping Since` and `Latest v{version}` instead of `0.0 ★`.

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    apps: '6754769898'
    countries: 'kr,us'
    themes: 'apple-light,github-dark'
```

</details>

<details>
<summary><strong>2. Personal Account + Company / Club Apps (Exclude Legacy Test Apps)</strong></summary>

Automatically collects all apps from your personal developer account, adds apps shipped under company/club accounts, and hides unwanted legacy IDs.

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    artist_id: '123456789'
    apps: '6473753684,333903271'
    exclude_apps: '999888777'
    countries: 'kr,us'
    title: 'Your Name'
    themes: 'apple-light,github-dark'
```

</details>

<details>
<summary><strong>3. Global Multi-Storefront Weighted Rating</strong></summary>

Query up to 5 storefronts. The first storefront sets localized app titles; ratings are merged across all storefronts using exact count-weighted averages without double-counting apps.

```yaml
- uses: SeungJin051/appstore-readme-stats@main
  with:
    artist_id: '123456789'
    countries: 'kr,us,jp,gb,de'
    themes: 'apple-light,apple-dark'
```

</details>

<details>
<summary><strong>4. Side-by-Side 2-Column Layout (Aligned with Another 495×195 Card)</strong></summary>

```html
<p align="center">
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
        width="49%"
        valign="top"
        alt="App Store Developer Summary"
        src="https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_USERNAME/appstore-stats/appstore-apple-light.svg"
      />
    </picture>
  </a>
  <!-- Place your second 495x195 card here with width="49%" valign="top" -->
</p>
```

</details>

---

## Action Inputs

| Input               |  Required   |               Default                | Description                                                                                                                                                 |
| :------------------ | :---------: | :----------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `artist_id`         | Conditional |                 `''`                 | Apple developer ID (`apps.apple.com/.../developer/.../id<ID>`). Automatically collects all shipped apps. At least one of `artist_id` or `apps` is required. |
| `apps`              | Conditional |                 `''`                 | Comma-separated App Store `trackId`s (max 15). Merged and deduplicated when combined with `artist_id`.                                                      |
| `exclude_apps`      |  Optional   |                 `''`                 | Comma-separated App Store `trackId`s to exclude (useful for hiding legacy/test apps when using `artist_id`).                                                |
| `countries`         |  Optional   |                 `us`                 | Comma-separated ISO-2 storefront codes (max 5, e.g. `kr,us,jp`). First storefront takes priority for localized metadata.                                    |
| `themes`            |  Optional   |                `auto`                | Comma-separated theme names to generate (`appstore-{theme}.svg`). `auto` adapts light/dark inside one SVG.                                                  |
| `title`             |  Optional   |                 Auto                 | Custom header title override (defaults to developer name).                                                                                                  |
| `hide`              |  Optional   |                 `''`                 | Comma-separated metrics to hide: `ratings`, `reviews`, `genre`, `since`.                                                                                    |
| `output_dir`        |  Optional   |        `dist/appstore-stats`         | Local directory where generated SVGs are written.                                                                                                           |
| `target_branch`     |  Optional   |           `appstore-stats`           | Dedicated branch where generated SVGs are committed. Set to `''` to only write files locally. Existing unrelated files on that branch are preserved.        |
| `commit_message`    |  Optional   | `chore: update App Store stats card` | Commit message for `target_branch`.                                                                                                                         |
| `token`             |  Optional   |        `${{ github.token }}`         | Token with `contents: write` permission for pushing to `target_branch`.                                                                                     |
| `fallback_on_error` |  Optional   |               `false`                | When `true`, writes a clean fallback status SVG instead of failing the job on lookup errors.                                                                |

---

## Built-in Themes

| Theme         | Background            | Best For                                                     |
| :------------ | :-------------------- | :----------------------------------------------------------- |
| `auto`        | `#FFFFFF` ↔ `#0D1117` | Default — single SVG adapting to OS light/dark mode (1-line) |
| `apple-light` | `#FFFFFF`             | Light GitHub profiles                                        |
| `apple-dark`  | `#272729`             | Apple dark tile surface (`#2997ff` links)                    |
| `github-dark` | `#0D1117`             | Seamless blend with GitHub Dark default                      |
| `transparent` | `none`                | Custom backgrounds & light/dark profiles                     |

Want to add `tokyonight`, `dracula`, `nord`, or your own palette? It's a **1-file PR** in [`src/themes/index.ts`](src/themes/index.ts) — see [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Troubleshooting & FAQ

- **My README shows a broken image icon:**
  1. Check that **Step 2 (`Run workflow`)** succeeded and created the `appstore-stats` branch in your profile repo.
  2. Check that your profile repository (`username/username`) is **Public** — `raw.githubusercontent.com` cannot serve images from Private repositories.
  3. Double-check that `YOUR_USERNAME` in the URL matches your **exact** GitHub handle and that the SVG filename (`appstore-apple-light.svg`, `appstore-transparent.svg`, etc.) matches your workflow's `themes:` input.
- **`403 Permission denied` when pushing to `appstore-stats`:**
  Go to your profile repo **Settings → Actions → General → Workflow permissions** and enable **Read and write permissions**.
- **Regional app (e.g. Korea-only) returns "No apps found":**
  Apple's Lookup API defaults to `us`. Include your storefront country in `countries: 'kr,us'`.
- **How do I update immediately or more frequently?**
  Trigger **Run workflow** manually anytime (~15 seconds), or change `cron: '0 0 * * *'` to `cron: '0 */6 * * *'` (every 6 hours). To bypass GitHub Camo's image cache immediately, append `?v=2` to your SVG URL.
- **GitHub 60-day schedule pause:**
  GitHub automatically disables `schedule: cron` workflows in public repositories after 60 days of no repository activity. Re-enable anytime with 1 click in the **Actions** tab.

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
pnpm generate --apps=6473753684 --countries=us,kr --themes=apple-light,github-dark
```

## License

[MIT](LICENSE) — App Store is a service mark of Apple Inc. This project is an independent open-source tool using Apple's public iTunes Lookup API.
