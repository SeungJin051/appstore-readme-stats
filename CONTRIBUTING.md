# Contributing to `appstore-readme-stats`

Thank you for considering contributing! This repository is intentionally structured so adding a new card theme or improving the SVG renderer takes just a few minutes.

## Adding a New Theme

All color palettes, display labels, and light/dark appearance metadata live in a single source of truth — [`src/themes/index.ts`](src/themes/index.ts) — using the flat `ThemeDefinition` interface:

```ts
export interface ThemeDefinition {
  label: string // Human-readable name shown in the Web Builder
  appearance: 'light' | 'dark' | 'auto' // Controls preview surface & <picture> pairing
  bg: string // Card background color ('none' supported)
  border: string // Outer border stroke color
  title: string // Header title text color
  textPrimary: string // Primary stat & app title color
  textMuted: string // Secondary label color (aim for WCAG 2.1 AA >= 4.5:1)
  accent: string // Accent color
  star: string // Rating star fill color
  pillBg: string // Inset panel & badge background color
}
```

### Steps

1. Fork the repository and create a branch (e.g. `feat/theme-tokyonight`).
2. Add your theme entry to `THEMES` in [`src/themes/index.ts`](src/themes/index.ts) using lowercase kebab-case naming (e.g. `tokyonight`, `dracula`, `nord`). The Web Builder, CLI, and GitHub Action pick it up automatically.
3. Verify formatting, types, lint, tests, and rebuild the committed Action bundle (`dist/index.js`):
   ```bash
   pnpm install
   pnpm format:check
   pnpm typecheck
   pnpm lint
   pnpm test
   pnpm build
   ```
4. Commit both `src/themes/index.ts` and the updated `dist/index.js`, then open a Pull Request following [Conventional Commits](https://www.conventionalcommits.org/) (e.g. `feat: add tokyonight theme`) with a preview screenshot of your card.

## Development Guardrails

Please keep these domain guardrails in mind for all PRs:

- Use `pnpm` only (do not commit `package-lock.json` or `yarn.lock`).
- **Never embed external `https://` image URLs** in generated README SVGs (GitHub Camo blocks them; icons must be inlined as Base64 Data URIs).
- **Never encode `image/webp`** inside SVGs (Safari fails to decode Base64 WebP in standalone SVGs; use PNG/JPEG only).
- **Always pass business text through `escapeXml()`** (`src/shared/xml.ts`) before inserting into SVG markup.
- Run `pnpm build:action` whenever you change Action/card/theme code so `dist/index.js` stays in sync (CI checks `git diff --exit-code dist/index.js`).
