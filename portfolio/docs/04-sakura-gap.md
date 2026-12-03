# 04 · Sakura vs heyalok.com: measured gap analysis and plan

Mode **Pixel** is renamed **Sakura** and rebuilt with a Japanese art direction. Ink is unchanged.
This file is the plan, the decision log and the status board. Rows are marked **done** with the commit that closed them.

## How this was measured
- **Tool:** `scripts/capture-ref.mjs` (Playwright, Chromium). Raw output is in `docs/sakura-ref/`, which is gitignored: it is reference only, never shipped, and none of heyalok's code, images or text enters the repo.
- **Sites:** heyalok.com Home plus every internal page it links to (`/blog`, `/works`, `/projects`, `/extras`, `/extras/zed`, `/game`, `/books`, `/tools`, `/about`, a 404), and ours (local `next start`, `mode=sakura`, all routes).
- **Matrix:** viewports 1440 / 1024 / 390, themes dark and light, full-page screenshots.
- **Home at 1440:** `getComputedStyle` per element type, every `@keyframes` from the CSSOM, `document.getAnimations()` at load, after 3 s, while scrolling and on hover, the hover state deltas of 25 interactive elements, the focus ring, the ⌘K dialog, and the header after scrolling. One video per site covers first load, slow scroll, hovers, the theme toggle and ⌘K.
- **Our baseline:** the Phase 0 build (rename + fonts, before the Sakura art).

Values are as computed by Chromium. heyalok reports colours in `lab()` / `oklab()`; the hex values in parentheses are close equivalents.

## Decision log
| # | Decision | Why |
|---|---|---|
| D1 | Rename Pixel → **Sakura**. `?mode=pixel` 308-redirects to `?mode=sakura`, a `pixel` cookie is served as Sakura and upgraded, and `/pixel/*` redirects to the clean URL. | Old shared links and returning visitors keep working. |
| D2 | **Fonts: Shippori Mincho B1 (Latin) + Inter + Geist Mono.** I rendered Home in 3 pairings at 1440 and 390 (`docs/sakura/font-pairings-*.png`): (a) Instrument Serif + Geist, (b) Fraunces + Geist, (c) Shippori Mincho B1 + Inter. | (c) is the most legible at section-title sizes (22–36px): (a) is condensed and thin at those sizes. Its mincho stroke contrast reads as Japanese typesetting, which (b) does not. Inter is already Ink's body font, so Sakura adds only one display file. All three are SIL OFL 1.1, self-hosted by next/font. |
| D3 | Display and body fonts are preloaded. next/font preloads per route, and both modes share one route, so Ink also preloads the one 32 KB Shippori file. Shippori is **self-hosted from the Latin files via next/font/local**: through next/font/google this CJK family shipped as ~140 unicode-range slices, all of them preloaded (LCP went from 0.9 s to 1.7 s in both modes). Shippori and Sakura's own Geist Mono instance use `display: optional`, so a late font never re-flows the hero (CLS 0); Ink's fonts are unchanged. | There is no per-mode preload in next/font. With one small file, Ink scores 100 (see Verification). |
| D4 | Accent is vermilion (shu-iro), not `#FF4F00`: `#EE5A3F` in dark (5.27:1 on cards, 6.2:1 on black). In light, `#E8452C` is used for fills and focus rings and `#B9321F` for text (5.32:1). | The brief's `#E8452C` is only 3.54:1 on lavender, so it fails AA for text. The orange-text rule from the previous plan still applies. |
| D5 | Contribution grid uses **GitHub's own greens** in both modes and themes (light `#ebedf0 #9be9a8 #40c463 #30a14e #216e39`, dark `#161b22 #0e4429 #006d32 #26a641 #39d353`). | Owner's request (2026-12-03), replacing the earlier blossom-pink scale: green reads as GitHub activity at a glance. |
| D6 | **All Sakura art is one lazy client chunk.** It is mounted only in Sakura, after first paint (`requestIdleCallback`, 1.5 s timeout), and portals into server-rendered `[data-art-slot]` boxes that reserve the space. | Zero art bytes in Ink, no CLS, no LCP cost. |
| D7 | **Every looping element is an HTML wrapper animated with CSS transform/opacity**: tree boughs, banner layers, mist, foliage. Particles and koi use a canvas with one requestAnimationFrame loop each, which runs only while on screen. | Transform animations on SVG elements force an SVG layout every frame; in v3 that cost about 1 s of TBT. Compositor-only loops avoid it. |
| D8 | The tree is generated at **build time** (`scripts/gen-sakura-tree.mjs`, seeded) into `tree-data.ts`: trunk + 5 swaying boughs, 616 blossoms, winter snow caps and plum marks, 13.7 KB gzipped. | The rules ask for build-time generation; nothing is computed per visit. |
| D9 | **Seasons** follow the month (Mar–May spring, Jun–Aug summer, Sep–Nov autumn, Dec–Feb winter). ⌘K has *Season: auto/spring/summer/autumn/winter*, stored in localStorage and applied as `<html data-season>` by the head script before paint. One drawing and one particle system; only the palettes and particle shapes change. | |
| D10 | **Mascot: a tanuki**, not a cat. It is a real `<button>` (keyboard wave), hidden below 1280px, where the tree becomes a corner branch. | The brief asks for an original mascot that doesn't crowd phones. |
| D11 | ~~Kanji as decoration (section seals, footer hanko, 404 seal).~~ **Superseded by D17:** no kanji anywhere. | |
| D12 | **Not reproduced:** route index with game/books/tools, view counter, "Rebuild" button, blurred employer names, empty widgets, Dark Reader lock. | These are flaws fixed in WEB-PRESENCE-PLAN §1; reintroducing them is not allowed. |
| D13 | The 404 route re-renders `<html>` on the client and dropped the theme class and season (a v3 bug, both modes). The provider now restores them on mount. | Found during this capture. |
| D14 | The tree ships as build-time SVG markup per layer, and the art pieces mount one per idle slot. | A single React mount of the art was a 276 ms long task; split up, TBT is 80–110 ms. |
| D16 | Header leaves and blossoms removed; Home shows only the 4 deployed projects (those with a live link), as text-only cards; ONE and Voltic removed from the site. | Owner's requests (2026-12-03): a clean header and a landing page of shipped work only. |
| D15 | Particles render behind the hero tiles: they show over the banner and in the gaps, never over text. | Snow over body text hurt readability in the first render. |
| D17 | No kanji anywhere; the footer key legend (⌘K / M / D) and the first-visit brush hints are removed. The shortcuts still work. | Owner's request (2026-12-03). |
| D18 | **Sakura is the default mode** (`DEFAULT_MODE`). Ink is one click or `m` away, and a stored choice still wins. | Owner's request (2026-12-03). |
| D19 | Home gets a Certifications section (3 tiles, link to all). Home sections are shortened: 4 projects with no stack chips, 3 work items, 3 commits, 3 certifications. | Owner's request (2026-12-03): a shorter landing page. |
| D20 | Koi pond rewritten: koi have a follow-the-leader spine that undulates, tapered bodies, translucent fins, kohaku/shōwa/ogon/asagi patterns, soft floor shadows, caustic light, lily pads with lotus, sparkles. Clicks and mouse moves make ripples that the fish flee. **Sound** is synthesised with Web Audio (no files): a drop on each click, plus an ambient water bed behind a "Pond sound" toggle (`aria-pressed`, remembered, off by default, paused when the tab is hidden). | Owner's request (2026-12-03). No audio plays before a user gesture, so there is no autoplay. |

## Gap table
Severity: **M** = major, **m** = minor. Decision: *match* / *adapt* / *beat it* / *keep ours*.

### Tokens and colour
| ID | Page / section | heyalok (measured) | Ours, before (measured) | Sev | Decision | Files | Status |
|---|---|---|---|---|---|---|---|
| T1 | Global bg, dark | `lab(0 0 0)` (#000) | `#000` | m | match | sakura-tokens.css | already equal |
| T2 | Global bg, light | `lab(95.5 4.2 -3.85)` (≈#f8f0fa lavender) | `#f8f0fa` | m | match | sakura-tokens.css | already equal |
| T3 | Text / muted | fg `lab(98.3)` (#fafafa), muted `lab(66.1)` (#a1a1a1) | `#fafafa` / `#a1a1a1` (6.94:1 on cards) | m | match | – | already equal |
| T4 | Borders | `rgba(255,255,255,.10)`, dashed `.07` | `#ffffff1a`, dashed | m | match | – | already equal |
| T5 | Accent | none (UI is greys; green only in contributions and the neo switch) | `#FF4F00` | M | **beat it**: one vermilion accent, AA-tuned per theme (D4) | sakura.css | done (2a3add2) |
| T6 | Contribution colours | 5 greens | 5 greens (ONE tokens) | m | **match**: GitHub greens in both modes (D5) | globals.css, sakura.css | done |
| T7 | Text selection | none (browser default) | accent at 28% | m | keep ours | globals.css | – |
| T8 | Focus ring | `1px auto` grey at 50% (oklab .556 / .5) | `2px solid` accent, offset 2px | M | **beat it** (visible, AA) | globals.css | already ours |
| T9 | Scrollbar | default | default | m | keep (no custom scrollbars) | – | – |
| T10 | Palette per season | none (static) | none | M | **beat it**: 4 season palettes from one token set (D9) | sakura-art.css | done (8f8fdca) |

### Typography
| ID | Page / section | heyalok | Ours, before | Sev | Decision | Files | Status |
|---|---|---|---|---|---|---|---|
| F1 | Body text | Geist Pixel Square 16/24, weight 500, used for all body copy | Inter 16/27.2 | M | **beat it**: readable sans for body (flaw 8) | – | already ours |
| F2 | Name (h1) | Pixelify Sans 30/30, uppercase "ALOK MISHRA" | Pixelify 72px (v3) → Shippori Mincho B1 68px, 500 | M | **beat it**: elegant display serif, larger, sentence case | layout.tsx, sakura.css | done (fceff5b) |
| F3 | Section titles (h2) | Geist Pixel 24/32 "Experience" | 11px mono label "01 · PROJECTS" | M | **adapt**: Shippori 22–26px, title case, plus mono index and kanji seal | sakura.css, Section.tsx | done (2a3add2) |
| F4 | Card titles (h3) | 18/28, 600, −0.45px | Shippori 22–36px | m | keep ours | – | – |
| F5 | Micro labels | Geist Pixel 11px uppercase, +0.55px | Geist Mono 11px uppercase, +0.14em | m | match (spacing), keep mono | – | – |
| F6 | Body links | 12px at 60% opacity, icon links | 14–15px named links ("Code: dhrma-tech/ONE") | M | **beat it** (flaw 9) | – | already ours |
| F7 | Pixel fonts | Pixelify + Geist Pixel everywhere | Pixelify + Geist Pixel (v3) | M | **removed** from Sakura and the repo | layout.tsx, app/fonts | done (fceff5b) |

### Layout
| ID | Page / section | heyalok | Ours, before | Sev | Decision | Files | Status |
|---|---|---|---|---|---|---|---|
| L1 | Content width at 1440 | ~525px centred column; about 63% of the viewport is gutter filled with art | 12-col bento up to 1440, no gutters | M | **beat it** (flaw 1) | – | already ours |
| L2 | Header | fixed, a notched tab cut into the banner, icon + label nav, ferns/flowers above | sticky floating bar, labels only | M | **adapt**: keep the bar; add original corner foliage that sways and rustles on hover (A3); no notch cutting into the art | SiteHeader.tsx, Foliage.tsx | done (8f8fdca) |
| L3 | Hero | anime artwork banner, square avatar overlapping it, pixel name, icon socials, view counter | pixel workshop banner, pixel avatar, intro + status tiles | M | **beat it**: original night/dawn banner, round portrait with vermilion ring, tree in its own grid area at ≥1280 | HeroSakura.tsx, sakura.css | done (2a3add2, 8f8fdca) |
| L4 | Side art placement | tree and cat in the right gutter (needs the narrow column) | none | M | **beat it**: the tree grows in a 3-col hero area beside the tiles, full width kept; a corner branch below 1280 | HeroSakura.tsx, sakura-art.css | done (8f8fdca) |
| L5 | Phone (390) | single column; header foliage kept; Projects section blank | single column | m | **beat it**: corner branch, particles cut to 15, no tanuki | sakura-art.css | done (8f8fdca) |
| L6 | 1024 | narrow column, art clipped | bento 6-col; tree hidden | m | adapt: corner branch on the banner | sakura-art.css | done (8f8fdca) |

### Sections
| ID | Page / section | heyalok | Ours, before | Sev | Decision | Files | Status |
|---|---|---|---|---|---|---|---|
| S1 | Experience | 2 roles, employer names **blurred**, dates | 4 named roles, index rows, link to /work | M | keep ours / beat it (flaw 4) | – | already ours |
| S2 | GitHub | grid, month labels, **Mon/Wed/Fri labels**, legend, total, WakaTime chip | grid, months, legend, total, recently shipped | m | **match**: weekday labels added (Sakura only, Ink unchanged) | ContributionGrid.tsx, sakura-art.css | done (fe6dec3) |
| S3 | Projects (Home) | section **renders empty** at every viewport we captured | bento with screenshots and named links | M | beat it (flaw 2/5) | – | already ours |
| S4 | Extras | one guide ("Set up my Zed config") | none | m | keep ours (no placeholder section; Writing shows once posts exist) | – | – |
| S5 | Route index | "More to explore": 7 rows incl. game/books/tools + preview panel | header nav + ⌘K | m | keep ours (D12, flaw 7) | – | – |
| S6 | Quote | centred 28px in a dashed frame, attribution between hairlines | centred, words fade in | m | match; display serif now | sakura.css | done (2a3add2) |
| S7 | Footer | notched top edge, 4 icon columns, © line | notched, 3 columns, key legend | M | **beat it**: koi pond strip (click ripples) + hanko seal + notch kept | FooterSakura.tsx, Koi.tsx | done (8f8fdca) |
| S8 | View counter | "3,652 👁" in the hero | none | m | keep ours (gimmick) | – | – |
| S9 | "Rebuild" button | top-left gutter | none | m | keep ours (dead affordance) | – | – |

### Art
| ID | Page / section | heyalok | Ours, before | Sev | Decision | Files | Status |
|---|---|---|---|---|---|---|---|
| A1 | Side tree | static bitmap red tree (image) in the gutter | none | M | **beat it**: generated SVG sakura (seeded, build time), 5 boughs swaying 6–10 s on the compositor, layered pinks + canopy wash, sumi-ink trunk, 4 seasons | gen-sakura-tree.mjs, Tree.tsx | done (8f8fdca) |
| A2 | Mascot | static cat image under the tree | none | M | **beat it**: tanuki with blink, ear twitch (8 s), eyes follow the cursor, wave on click/keyboard | Tanuki.tsx | done (8f8fdca) |
| A3 | Header framing | fern and flower images at the header top | none | M | **removed at the owner's request**: the header stays clean (no leaves or flowers) | – | removed |
| A4 | Particles | 20 CSS particles (`banner-fall` + `banner-sway` = 40 animations) in the banner, always running, never paused off-screen | none (v3 stars) | M | **beat it**: one canvas, ≤40 desktop / 15 phone, gusts every 15–25 s, paused when hidden or off-screen, none under reduced motion, season shapes (petals, fireflies, momiji, snow) | Particles.tsx | done (8f8fdca) |
| A5 | Annotations | hand-drawn arrows always visible ("Click here to switch the theme or press d", "Watch this") | none | m | **beat it**: brush-stroke arrows for ⌘K and `m`, first visit only, auto-dismiss | Hints.tsx | done (8f8fdca) |
| A6 | Banner | static artwork image (dark/light variants) | pixel workshop SVG | M | **beat it**: SVG night (moon + halo, stars) / dawn (sun), layered Fuji, torii, flickering stone lanterns, drifting mist, 3-layer parallax, season tints | Banner.tsx | done (8f8fdca) |
| A7 | 404 | themed page: pixel "404", fern illustrations | plain text page | M | **adapt**: Sakura 404 with display numerals, 迷 seal, falling particles, corner branch; Ink 404 unchanged | not-found.tsx, sakura-art.css | done (fe6dec3) |
| A8 | Left gutter branch | green leaves in the left gutter | none (no gutters) | m | keep ours (no gutters) | – | – |

### Motion
| ID | Page / section | heyalok | Ours, before | Sev | Decision | Files | Status |
|---|---|---|---|---|---|---|---|
| M1 | Keyframe vocabulary | 41 keyframes (`banner-fall`, `contribution-cell-settle`, `route-index-march`, `scene-*`, `project-art-*`, sonner …) | ONE ports (`one-*`) | m | match names where shared; add `sk-*` for the art | motion.css, sakura-art.css | done (58a8f49) |
| M2 | Animations at load / after 3 s | 40 running / 40 running, continuously | 22 / 1 | M | **beat it**: loops run only in view, after first paint | – | done (8f8fdca) |
| M3 | Contribution settle | `contribution-cell-settle` | `one-settle` +2 ms per cell | m | match | – | already ours |
| M4 | Entrance | `iso-scene-in` on in-view | settle/quote only | m | **match**: fade + rise 8px, stagger 40 ms, below the fold only (no LCP cost) | SakuraLayer.tsx, sakura-art.css | done (58a8f49) |
| M5 | Tokens | ad hoc per component | ONE tokens | m | **beat it**: one motion file with named durations and eases (calm, no bounce) | motion.css | done (58a8f49) |
| M6 | Reduced motion | not observed in the captured CSSOM | loops off | M | **beat it**: static art, no particles, no parallax, no entrance | sakura-art.css, Particles.tsx | done (8f8fdca, 58a8f49) |
| M7 | Paused-loop bug | n/a | fixed in v3 (ONE's order un-paused loops) | M | keep fixed; rule documented in motion.css | motion.css | done (58a8f49) |
| M8 | Theme toggle | `d` key, class flip, no transition | `d` + View Transition crossfade | m | keep ours | – | already ours |
| M9 | Hover | nav none; ⌘K bg tint; links colour; "Run" colour + border | nav colour, borders, underline, card lift | m | match; foliage rustle added | sakura-art.css | done (8f8fdca) |

### Micro details
| ID | Page / section | heyalok | Ours, before | Sev | Decision | Files | Status |
|---|---|---|---|---|---|---|---|
| U1 | ⌘K | blurred backdrop, "Search every blog post…", posts only | pages, projects, actions | M | **beat it**: + Season commands in Sakura | lib/palette.ts, CommandPalette.tsx | done (8f8fdca) |
| U2 | Sticky header on scroll | fixed, same bg, no shadow | sticky bar | m | match | – | already ours |
| U3 | Cursor | pointer on links | pointer; crosshair on the koi pond | m | match / adapt | sakura-art.css | done (8f8fdca) |
| U4 | Copy toast | none observed | toast | m | keep ours | – | – |
| U5 | Skeleton | `blog-skeleton-sweep` | contribution skeleton | m | match | – | already ours |
| U6 | Nav icons | icon + label | labels only | m | keep ours (cleaner, named) | – | – |
| U7 | Socials | icon-only | named text chips | m | keep ours (named links) | – | – |
| U8 | Kanji / Japanese motifs | none | none | m | **beat it**: decorative seals (D11) | Section.tsx, FooterSakura.tsx | done (2a3add2, 8f8fdca) |
| U9 | Route transitions | none observed | none (View Transition on mode switch only) | m | keep | – | – |

## Phases (by dependency)
| Phase | Scope | Commit |
|---|---|---|
| PH0 | Rename + fonts (D1–D3) | fceff5b |
| – | This document + capture script | 8208d18 |
| PH1 | Tokens, primitives, layout: palette (D4, D5), section titles + kanji seals, hero grid with the tree area, art slots, footer pond slot, pixel art removed | 2a3add2 |
| PH2 | Art: tree, banner, particles, foliage, tanuki, koi, hints, seasons + ⌘K | 8f8fdca |
| PH3 | Motion: tokens, entrance, idle start, reduced motion | 58a8f49 |
| PH4 | Micro: weekday labels, Sakura 404, attribute restore (D13) | fe6dec3 |
| PH5 | Verify + budgets: local display font, build-time tree markup, staggered mount, tests | 95ff594 |

## Verification (PH5)
| Check | Result |
|---|---|
| typecheck · lint · unit | pass · pass · 76 tests |
| e2e (Playwright, `next start`) | 64 tests: mode + legacy alias, no-flash, keys, ⌘K, seasons (month default before paint, ⌘K apply/persist, Sakura-only, winter visuals), art mount, tanuki click + Enter, hints once, reduced motion (no particles, 0 running animations, no parallax), Ink never mounts art |
| axe WCAG 2.1 AA | 0 violations: 8 pages × ink/sakura × light/dark |
| Lighthouse mobile, Home (final run) | Ink **100** · Sakura **100**; LCP 0.9 s · 0.9 s; CLS 0 · 0; TBT 80 ms · 80 ms; A11y/BP/SEO 100. Across the last 3 runs, Sakura scored 99–100 with TBT 80–110 ms. Reports in `docs/lighthouse/` |
| Sakura art JS | **31.7 KB gz** (2 lazy chunks; budget 45 KB); 0 KB in Ink |
| Scroll (Chrome trace + rAF, 1440×900, no throttling, art running) | Sakura 60 fps, p95 16.7 ms, p99 16.8 ms, 0 frames > 33 ms (1,831 frames); Ink identical. `docs/sakura/perf.json` |
| Ink unchanged | Pixel diff against the v3 screenshots: only the header switch label ("Pixel" → "Sakura", as required) and live GitHub data differ |

### Where Sakura beats the reference (the "beat it" rows)
- **Layout (L1, L4).** The reference column is ~525px, with art filling the gutters. Ours is a full-width bento up to 1440px, and the tree grows in its own hero grid area, so there are no empty gutters.
- **Tree (A1).** The reference uses one static bitmap. Ours is a seeded SVG generated at build time: five boughs swaying on the compositor and four seasons from one drawing (bare winter branches with snow caps and plum blossoms).
- **Mascot (A2).** The reference cat is a static image. The tanuki blinks, twitches an ear, follows the cursor with its eyes and waves on click or keyboard. It is an accessible button.
- **Particles (A4).** The reference runs 40 CSS animations forever, even off-screen. Ours is one canvas with at most 40 particles and periodic gusts; it pauses off-screen or when the tab is hidden, and nothing moves under reduced motion. The particles change shape with the season.
- **Banner (A6).** The reference uses a static image. Ours is a living scene (moon halo, flickering lanterns, mist) with parallax, and it changes for theme (night / dawn) and season.
- **Header framing (A3).** The reference uses images. Ours is generated SVG foliage that sways and reacts on hover.
- **Annotations (A5).** The reference arrows are always on screen. Ours appear once, on the first visit, and dismiss themselves.
- **Footer (S7).** Ours adds a koi pond with click ripples and a hanko seal, and keeps the notched shape.
- **Type, links, focus, motion (F1/F2/F6, T8, M2/M5/M6).** Body text is in a readable sans. Links are named. The focus ring is 2px and AA-visible. Motion runs off one token file, starts after first paint and respects reduced motion.
- **⌘K (U1).** The reference searches blog posts only. Ours covers pages, projects, actions and seasons.

### Kept ours (and why)
No route index with game/books/tools, no view counter, no "Rebuild" button, no blurred employers, no empty Projects block, no icon-only socials and no Dark Reader lock. All of these are flaws fixed in WEB-PRESENCE-PLAN §1, so they stay out.
