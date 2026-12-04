# Portfolio: Dharmaraj Aparadh

Next.js 16 (App Router, React 19), Tailwind 3, MDX content, profile and projects from ONE's public API, Postgres in ONE's Supabase project (views, Now, Ask), deployed on Vercel.
Two display modes, switched like dark/light:

| | **Ink** (default) | **Sakura** |
|---|---|---|
| Feel | Calm, professional single column | Full-width bento, Japanese art direction (sakura, sumi-e, ukiyo-e flat colour) |
| Palette | Paper / ink, accent `#FF4F00` | ONE tokens (`styles/sakura-tokens.css`), black / lavender, blossom pinks, vermilion accent |
| Type | Inter Tight, Inter, Geist Mono | Shippori Mincho B1 (display), Inter (body), Geist Mono (labels) |

Design and architecture: [`docs/03-two-modes.md`](docs/03-two-modes.md) (mode system) and [`docs/04-sakura-gap.md`](docs/04-sakura-gap.md) (Sakura, measured against heyalok.com).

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
| `npm run screenshots` | Every page × 1440/390 × ink/sakura × light/dark → `docs/screenshots/v3/all/` (gitignored) |
| `node scripts/capture-covers.mjs [slug…]` | Real screenshots of live projects → `public/projects/<slug>/cover.jpg` |
| `npm run index-content` | Rebuild the Ask knowledge base |

## How the modes work

- `<html data-mode="ink|sakura">` is rendered on the server. `proxy.ts` rewrites `/x` to the prerendered `/{mode}/x` from `?mode=` (shareable, stored in the `mode` cookie) or the cookie; `/ink/*` and `/sakura/*` redirect to the clean URL. The old name `pixel` (query, cookie or path) still works and is upgraded to `sakura`.
- Theme is a class on `<html>` (`light` / `dark`) set by a tiny head script before paint (stored theme, else OS in Ink, dark in Sakura).
- Keys: `m` mode, `d` theme, `Ctrl/⌘ K` command palette. Switching runs in a View Transition (instant under reduced motion).
- Only three components have per-mode variants (hero, project grid, footer); everything else is one tree styled by `[data-mode]` CSS.

## Content

All reads go through `lib/data/` (zod-typed, async: `getProfile`, `getProjects`, `getExperience`, `getNow`, `getStats`, …). ESLint blocks direct imports of `data/*` elsewhere.

| Data | Source | Fallback |
|---|---|---|
| Profile, experience, education, certifications, skills | ONE `GET /api/public/profile` (`ONE_API_URL`, cached 5 min, tag `profile`) | `data/snapshot.json`, then `data/*.ts` |
| Which projects, their facts, order, status, links, GitHub stats | ONE `GET /api/public/projects` (tag `projects`), merged by slug with `content/projects/<slug>.mdx` (case study, cover, alt text) | `data/snapshot.json`, then the MDX alone |
| Now items, availability badge | `portfolio.now_items` / `site_settings` (tags `now`, `profile`) | `data/now.ts`, no date |
| View counts, Ask index and logs | `portfolio.*` via `PORTFOLIO_DATABASE_URL` (`lib/db.ts`, role `portfolio_server`, transaction pooler) | hidden |
| Live from ONE | ONE `GET /api/public-stats` (tag `stats`) | hidden |

`npm run snapshot` (runs before every build) refreshes `data/snapshot.json`; an endpoint that fails keeps its old copy. ONE calls `POST /api/revalidate` with `x-revalidate-secret` and `{"tags": ["projects", "profile", "stats"]}` after each sync; only `projects`, `profile`, `stats`, `now` and `portfolio-public` are honoured (no body = all). The tables and the `portfolio_server` role are ONE's migration `0006_portfolio.sql`; see ONE's `docs/PORTFOLIO-DB.md`.

## Fonts (all SIL OFL 1.1, self-hosted)

Inter, Inter Tight, Instrument Serif, Shippori Mincho B1 via `next/font/google`; Geist Mono via `next/font/local` (`app/fonts/`, licence alongside).
