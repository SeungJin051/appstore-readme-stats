## Summary

<!-- Describe what this PR changes and why. -->

## Checklist

- [ ] Used `pnpm` only (no `package-lock.json` or `yarn.lock`)
- [ ] Passed `pnpm format:check && pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- [ ] Rebuilt `dist/index.js` via `pnpm build:action` (if Action, card, service, or theme code changed)
- [ ] Followed SVG guardrails (no external image URLs in Action/downloaded SVGs, no `image/webp`, all dynamic text passed through `escapeXml()`)
- [ ] Attached a light/dark preview screenshot (for visual or theme changes)
