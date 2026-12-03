# Portfolio: Dharmaraj Aparadh

Next.js 16 (App Router, React 19), Tailwind 3, MDX content, Supabase (views, Now, Ask), deployed on Vercel.
Two display modes, switched like dark/light:

| | **Ink** (default) | **Pixel** |
|---|---|---|
| Feel | Calm, professional single column | Full-width bento in the ONE / heyalok school |
| Palette | Paper / ink, accent `#FF4F00` | ONE tokens (`styles/pixel-tokens.css`), black / lavender, accent `#FF4F00` |
| Type | Inter Tight, Inter, Geist Mono | Pixelify Sans (display), Geist Pixel (labels), Inter (body), Geist Mono |

Design and architecture: [`docs/03-two-modes.md`](docs/03-two-modes.md).

## Run

```bash
npm install
npm run dev            # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run typecheck` / `lint` / `test` | tsc, ESLint 9, vitest (unit) |
| `npm run build` then `npm run test:e2e` | Playwright against `next start` (mode cookie, `?mode=`, no-flash paint, keys, axe in all 4 combinations) |
| `npm run lighthouse` | Mobile Lighthouse for Home in both modes → `docs/lighthouse/` (needs a running server on :3100) |
| `npm run screenshots` | Every page × 1440/390 × ink/pixel × light/dark → `docs/screenshots/v3/all/` (gitignored) |
| `node scripts/capture-covers.mjs [slug…]` | Real screenshots of live projects → `public/projects/<slug>/cover.jpg` |
| `node scripts/make-pixel-avatar.mjs` | Pixel avatar from `public/profile.jpeg` |
| `npm run index-content` | Rebuild the Ask knowledge base |

## How the modes work

- `<html data-mode="ink|pixel">` is rendered on the server. `proxy.ts` rewrites `/x` to the prerendered `/{mode}/x` from `?mode=` (shareable, stored in the `mode` cookie) or the cookie; `/ink/*` and `/pixel/*` redirect to the clean URL.
- Theme is a class on `<html>` (`light` / `dark`) set by a tiny head script before paint (stored theme, else OS in Ink, dark in Pixel).
- Keys: `m` mode, `d` theme, `Ctrl/⌘ K` command palette. Switching runs in a View Transition (instant under reduced motion).
- Only three components have per-mode variants (hero, project grid, footer); everything else is one tree styled by `[data-mode]` CSS.

## Content

All reads go through `lib/data/` (zod-typed: `getProfile`, `getProjects`, `getExperience`, `getNow`, `getStats`, …). Sources today: `data/*.ts`, `content/projects/*.mdx`, `content/bio.mdx`, Supabase, GitHub, ONE `/api/public-stats`. ESLint blocks direct imports of `data/*` elsewhere.

## Fonts (all SIL OFL 1.1, self-hosted)

Inter, Inter Tight, Instrument Serif, Pixelify Sans via `next/font/google`; Geist Mono and Geist Pixel Square via `next/font/local` (`app/fonts/`, licences alongside).
