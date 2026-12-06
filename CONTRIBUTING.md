# Contributing to `appstore-readme-stats`

Thank you for considering contributing! This repository is intentionally structured so adding a new card theme or improving the SVG renderer takes just a few minutes.

## Adding a New Theme (1-File PR)

All color palettes live in [`src/themes/index.ts`](src/themes/index.ts) with a flat `CardTheme` interface:

```ts
export interface CardTheme {
  bg: string // Card background color ('none' supported)
  border: string // Outer border stroke color
  title: string // Header title text color
  textPrimary: string // Primary stat & app title color
  textMuted: string // Secondary label color
  accent: string // Accent badge color
  star: string // Rating star fill color
  pillBg: string // Inset panel & badge background color
}
```

### Steps

1. Fork the repository and create a branch (e.g. `feat/theme-tokyonight`).
2. Add your theme entry to `THEMES` in [`src/themes/index.ts`](src/themes/index.ts) using lowercase kebab-case naming (e.g. `tokyonight`, `dracula`, `nord`).
3. Add a human-readable label in `THEME_LABELS` inside [`src/playground/App.tsx`](src/playground/App.tsx).
4. Verify everything passes and rebuild the Action bundle:
   ```bash
   pnpm install
   pnpm typecheck
   pnpm lint
   pnpm test
   pnpm build
   ```
5. Open a Pull Request following [Conventional Commits](https://www.conventionalcommits.org/) (e.g. `feat: add tokyonight theme`) with a screenshot or preview of your card.

## Development Guardrails

Please keep these domain guardrails in mind for all PRs:

- Use `pnpm` only (do not commit `package-lock.json` or `yarn.lock`).
- **Never embed external `https://` image URLs** in generated README SVGs (GitHub Camo blocks them; icons must be inlined as Base64 Data URIs).
- **Never encode `image/webp`** inside SVGs (Safari fails to decode Base64 WebP in standalone SVGs; use PNG/JPEG only).
- **Always pass business text through `escapeXml()`** (`src/shared/xml.ts`) before inserting into SVG markup.
- Run `pnpm build:action` whenever you change Action/card/theme code so `dist/index.js` stays in sync.
