# 03 · Two modes: Ink and Pixel

> **2026-12-03, v4:** the artistic mode "Pixel" was renamed **Sakura** and rebuilt with a Japanese art direction; pixel fonts and pixel art were removed. `?mode=pixel`, a `pixel` cookie and `/pixel/*` URLs still work and are upgraded to `sakura`. This document is kept as the v3 decision record; the current design is in [`04-sakura-gap.md`](04-sakura-gap.md).

Branch: `redesign/v3` (on top of `feat/live-from-one` d100ec2, so the Live-from-ONE widget is kept).
Sources read: `docs/WEB-PRESENCE-PLAN.md` §1, §2, §5, §5a · `ONE/docs/DESIGN-ANALYSIS.md` · `ONE/apps/web/src/styles/{tokens,motion,ui}.css` · `ONE/apps/web/src/art/scenes.tsx` · all of `portfolio/`.
heyalok.com was not re-opened. The ONE analysis covers everything this plan needs.

---

## 1. Mode architecture

### 1.1 State
| Switch | Values | Where it lives | Who reads it |
|---|---|---|---|
| **mode** | `ink` (default) · `pixel` | cookie `mode` (1 year, `SameSite=Lax`, path `/`) | middleware (server) → `<html data-mode>` |
| **theme** | `light` · `dark` · unset (= system) | `localStorage.theme`, the key next-themes already uses, so returning visitors keep their choice | inline head script → `<html class="light\|dark">` |

The two are independent. One rule links them: when no theme is stored, **Ink follows the OS and Pixel defaults to dark**.

### 1.2 Server render without giving up static pages
Reading `cookies()` in the root layout would make every page dynamic and slow down TTFB and Lighthouse. Instead:

- Every page moves under `app/[mode]/…`, with `generateStaticParams → [{mode:"ink"},{mode:"pixel"}]`. Each page is built twice, statically, and ISR still works for Home and Now.
- `middleware.ts` (renamed `proxy.ts` if we move to Next 16) runs on page requests only. Its matcher skips `api`, `_next`, `og`, metadata images, `sitemap.xml`, `robots.txt` and any path with a file extension. It:
  1. reads `?mode=` first: if it is `ink` or `pixel`, that mode wins and the cookie is set on the response, so the shared link sticks for later clicks;
  2. otherwise reads the `mode` cookie, falling back to `ink`;
  3. **rewrites** `/x` to `/{mode}/x`, so the URL the visitor sees does not change;
  4. sends direct hits on `/ink/*` or `/pixel/*` to `/*?mode=…` with a 308, so there are no duplicate URLs. Canonical tags stay mode-free.
- `app/[mode]/layout.tsx` is the root layout and renders `<html lang="en" data-mode={params.mode}>`. The first paint therefore has the right mode with no script.
- The `/api/*`, `og`, `sitemap`, `robots` and OG/Twitter image routes stay at the app root, unchanged.
- Unknown paths go to `app/[mode]/[...rest]/page.tsx`, which calls `notFound()` and renders `app/[mode]/not-found.tsx` in the current mode.

### 1.3 No-flash inline script (runs first in `<head>`, about 600 B)
1. **Theme:** reads `localStorage.theme`; if unset, Ink uses the OS setting and Pixel uses dark. It sets `class="light|dark"` and `color-scheme` before the body paints.
2. **Mode fallback:** if `?mode=` or the cookie disagrees with `data-mode`, which can only happen when a stale cached page or bfcache entry is served, it fixes the attribute and sets `data-mode-stale`. The provider reads the mode from `<html>`, so the variant slots follow it after hydration (see the as-built note in §1.4).

`next-themes` is removed. It cannot express "system means dark in Pixel", and its own script would race with ours. A small `ModeThemeProvider` (about 80 lines) replaces it and exposes `useMode()` and `useTheme()`.

### 1.4 Switching
- **Controls:** a segmented control `Ink | Pixel` in the header (`role="radiogroup"`, arrow keys, `aria-checked`), the key `m`, and the ⌘K commands "Switch to Pixel mode" / "Switch to Ink mode". Theme uses an icon button with an `aria-label` and the key `d`. Both keys are ignored while typing in inputs, textareas or contenteditable, and when a modifier is held.
- **Flow (as built):** `document.startViewTransition(async () => { set html[data-mode]; set cookie; await next task })`. Mode-scoped CSS applies the moment the attribute flips, and the `Variant` slots (§3) re-render from the same attribute, so the crossfade shows one finished frame.
- **Why not `router.refresh()`:** `[mode]` is the root layout's segment, so refreshing into the other mode is a root-layout change and Next does a full page load. Instead, each variant slot receives **both** variants as server-rendered props and shows the active one; only its markup is in the HTML. After a switch the client router still holds the old mode's tree, so the next click to an uncached page may do one full load. That load is correct, because the cookie is already set.
- **Crossfade:** `::view-transition-old/new(root)` at 220 ms with `--ease-soft`.
- **Reduced motion or no View Transitions API:** the change is applied instantly.
- **Theme toggle:** also wrapped in a view transition, with the same reduced-motion rule.

### 1.5 Keeping Pixel weight out of Ink
- **Fonts:** Pixelify Sans and Geist Pixel are declared with `preload: false`. Their `font-family` is only referenced under `[data-mode="pixel"]`, so browsers in Ink never download them.
- **Banner scene:** a `next/dynamic` chunk imported only by the Pixel hero. It is server-rendered inside a fixed `aspect-ratio` box, so there is no layout shift and it never appears in Ink HTML or JS.
- **Pixel CSS:** the selectors (frames, bento, notch, scene loops) are scoped to `[data-mode="pixel"]` in a single CSS file. That adds about 15 KB to Ink, which is accepted. Splitting the CSS per mode is not worth the risk here.
- **Variant components** are server components selected by `params.mode`, so only the active variant's markup and JS ship.

---

## 2. Tokens

### 2.1 One neutral layer that Tailwind reads
ONE's `tokens.css` and the current Ink tokens use the same names (`--muted`, `--accent`) with different meanings. To avoid the clash, Tailwind maps to a neutral layer `--c-*`, and each mode fills that layer:

```
bg  fg  muted(text)  subtle(border)  surface(card)  accent  accent-text  ring
```

Tailwind colours become `color-mix(in srgb, var(--c-bg) calc(<alpha-value> * 100%), transparent)`, so `/<alpha>` modifiers keep working. The component classes do not change: `bg-bg`, `text-muted` and the rest stay as they are.

### 2.2 Ink (today's palette, unchanged)
| | Light | Dark |
|---|---|---|
| bg / fg | `#FAFAF9` / `#0A0A0A` | `#0A0A0A` / `#EDEDED` |
| muted text | `#737373` (4.54:1) | `#8B8B8B` (5.81:1) |
| subtle / surface | `#E7E5E4` / `#FFFFFF` | `#262626` / `#141414` |
| accent (non-text: dots, underlines, focus) | `#FF4F00` (3.16:1, non-text AA) | `#FF6A3D` (6.96:1) |
| accent-text (new, for the rare orange text) | `#B83A00` | `#FF6A3D` |
| contribution grid | fg at 8 / 25 / 45 / 70 / 100 % | same |

Type stays as is: Inter Tight 600/800 (display), Inter 400/500 (body, 16px), Geist Mono (meta), Instrument Serif italic (wordmark only).

### 2.3 Pixel (ONE family)
- `portfolio/styles/pixel-tokens.css` is a **verbatim copy** of ONE's `tokens.css`, with the header comment `source: dhrma-tech/ONE apps/web/src/styles/tokens.css`. The only edit is the selectors: `:root,[data-theme=dark]` becomes `:root[data-mode=pixel].dark` and `[data-theme=light]` becomes `:root[data-mode=pixel].light`, because the portfolio switches theme with a class. Values and token names are unchanged.
- A mapping block below the copy fills the neutral layer:

| `--c-*` | Pixel dark | Pixel light |
|---|---|---|
| bg | `--background` `#000` | `#f8f0fa` (lavender) |
| fg | `--foreground` `#fafafa` | `#171318` |
| muted | `--muted-foreground` `#a1a1a1` (6.94:1 on card) | `#6c676d` (4.96:1) |
| subtle | `--border` `#ffffff1a` | `#e3dde5` |
| surface | `--card` `#171717` | `#faf3fc` |
| accent | **`#FF4F00`** (6.37:1 on #000) | **`#FF4F00`** for fills, dots and focus |
| accent-text | `#FF4F00` | **`#B83A00`** (5.17:1). Raw `#FF4F00` fails AA on lavender (2.96:1) |
| on-accent (text on orange buttons) | `#000` (6.37:1) | `#000` |
| contribution grid | `--contrib-0..4` greens (green is reserved for the grid, per §5.3) | same |

- **Type:** Pixelify Sans for display (hero name, section titles, big numbers). Geist Pixel Square for micro labels and chrome (nav, chips, index numbers, pills; 10–12px, uppercase, `--track-micro` 0.14em). Geist Mono for dates and tabular numbers. **Inter for all body text, 16px minimum.** Pixel fonts are never used for runs longer than one line.
- **Radius and space:** ONE's `--r-xs` 2px is the main radius, then `--r-md` 10px for big surfaces and `--r-pill`. Spacing uses `--s-*` on a 4px base.

### 2.4 Font licences (each one checked again at install)
| Font | Licence | How it is self-hosted |
|---|---|---|
| Inter, Inter Tight, Instrument Serif, Pixelify Sans | SIL OFL 1.1 | `next/font/google` (downloaded at build, served from our own origin) |
| Geist Mono | SIL OFL 1.1 | `next/font/local`, already in `app/fonts` with its LICENSE |
| Geist Pixel Square | SIL OFL 1.1 | `geist` npm package (`geist/font/pixel/square`, which wraps next/font/local). The LICENSE file is copied next to the font |

---

## 3. Components

### 3.1 Variant components (only where the layout truly differs)
| Slot | Ink | Pixel |
|---|---|---|
| `Hero` | Typographic full-bleed name with the photo set inline (today's look). Now building, availability and positioning in a row underneath | Banner scene (original SVG) with a pixelated avatar overlapping its bottom-left corner, the name in Pixelify, role, now building, the availability ping dot and socials, laid out as two bento tiles |
| `ProjectGrid` (Home featured + `/projects`) | Calm list. Each row has a 16:10 thumbnail, title, a `·` year separator, summary, status and named links | Bento cards: the first featured project is 2×2, the rest 1×1. Dashed frame with `+` corners, cover art, status chip, year and stack chips |
| `Footer` | One line: © year · name · "Now updated <date>" · links | Footer with a curved notch on its top edge, link columns (Pages / Elsewhere / Contact), the same date line, and a `d` / `m` / ⌘K key legend |

These are the only three. Everything else is shared markup restyled with `[data-mode]` CSS.

### 3.2 Shared components (one tree, styled per mode)
- `SiteHeader`: replaces the current two-bar header that duplicated the theme control.
  - Ink: a slim sticky bar.
  - Pixel: a floating bar with a notched tab.
  - Contents: wordmark, nav (Home · Projects · Work · Writing · About · Now), ⌘K button, `ModeSwitch`, `ThemeButton`. On mobile: a menu sheet plus the same three controls.
- `CommandPalette`: loaded lazily on the first ⌘K, Ctrl+K or button click. Uses the ONE `.palette` look in Pixel and a plain card in Ink.
  - Groups: Pages, Projects (all), Actions (Copy email with a toast, Open resume, Toggle theme, Switch mode), Elsewhere (GitHub, LinkedIn, X).
  - Fuzzy filter, ↑/↓/Enter/Esc, focus trap, returns focus to the trigger.
- `Section`: Ink keeps the lowercase mono label. Pixel draws a dashed frame with `+` corners and a `01 · PROJECTS` index eyebrow.
- `IndexRow`: experience preview and lists. Ink is a plain row. Pixel gets the numbered row with a marching underline and an arrow circle.
- `ContributionGrid`: real data, settle animation, skeleton, silent fallback.
- `RecentlyShipped`: commit list with the new filter.
- `LiveFromOne`: the widget from d100ec2. It is kept and now fed by `getStats().one` (§5).
- `Ask`, `QuoteBlock`, `Contact`, `ProjectMeta`, `CaseStudyLayout`, `PillLink` ("Show all projects →").
- `ModeSwitch`, `ThemeButton`, `ModeThemeProvider`, `KeyboardShortcuts`, `Toast`.
- Pixel-only art: `art/primitives.tsx` (`R`, `Stars`, `Frame`, ported from ONE) and `art/WorkbenchScene.tsx`, which is new (§4.2).

### 3.3 Removed
`next-themes`, `ThemeToggle` (its "Theme: …" label), `ContactForm` and `contact/prefill.ts`, the stock `app/favicon.ico`, and the two-bar header logic (`pastHero`, inert sticky clone).

---

## 4. Pages

### 4.1 Page map
One name per page, the same in the nav, palette, footer, `<title>`, sitemap and breadcrumbs.

| URL | Name | Content |
|---|---|---|
| `/` | Home | Hero · featured projects · experience preview · GitHub activity (contribution grid + recently shipped) · Live from ONE (hidden if no data) · Ask · quote · contact |
| `/projects` | Projects | Filters (All · AI & Workflows · Web, buttons with `aria-pressed`) and all 11 projects. The list ends with "11 projects · that's all". No infinite scroll |
| `/projects/[slug]` | (project title) | Cover/screenshot, status, year, dates, stack, named links ("Live: copy-dogg.vercel.app", "Code: dhrma-tech/CopyDogg"), Problem / What I built / Result, prev/next |
| `/work` | Work | Experience (all roles), education, certifications |
| `/writing` | Writing | Post list. It shows "First post soon" while there are no posts, and **the nav and palette hide Writing until a post exists**, same as today (§8, decision 1) |
| `/writing/[slug]` | (post title) | Unchanged |
| `/about` | About | Long bio (`bio.mdx`), photos, stack |
| `/now` | Now | Now items with the updated date, Live from ONE, recently shipped |
| `/resume` | n/a | Redirects to `/Profile.pdf` as today. Linked from the palette, footer and hero, never in the nav |

- Removed from the old one-page Home: the About blurb (now on `/about`), Stack (now on `/about`), Education and Certifications (now on `/work`). Home gets shorter and faster.
- There are no game, books, tools or other placeholder routes.
- The sitemap gains `/projects`, `/work`, `/writing` and `/now`.

### 4.2 Pixel Home layout
12-column bento, max 1440px, 16px gaps, no decorative gutters.

```
┌──────────────── banner scene (12) ────────────────┐
├─ intro: name · role · positioning (8) ─┬ status (4)┤  now building · open to internships · socials
├─ featured A (6×2) ─┬ featured B (6) ────────────────┤
│                    ├ featured C (3) ┬ featured D (3)┤
├─ experience preview, index rows (7) ┬ contribution grid (5) ┤
├─ Live from ONE (4) ─┬ Ask (8) ──────────────────────┤
├──────────────── quote (12) ───────────────────────┤
├──────────────── contact (12) ─────────────────────┤
└──── footer with curved notch ─────────────────────┘
```

- **Tablet (768–1279px):** 6 columns, so tiles fall into two columns.
- **Phone (<768px):** one column with 16px side padding.
- **Placement** uses `grid-template-areas` on `<main>`, so the DOM order matches Ink exactly.
- **When Live from ONE has no data,** Ask widens to all 12 columns, so no empty tile is left.

**Banner scene (original):** "Workbench at night". Drawn on an 8px grid in an 800×240 view box, with colours taken from the tokens:
- a desk with a monitor typing code (`anim-type`, blinking cursor);
- a two-joint robot arm placing a chip (`anim-glide`, the mechatronics nod);
- an oscilloscope trace (`anim-dash`);
- a gear turning (`anim-tick`);
- a small ATV silhouette for Team Gladiator;
- a soldering iron with steam (`anim-steam`);
- a starfield (`anim-twinkle`).

`#FF4F00` is the only warm accent. None of heyalok's or ONE's existing scenes are reused; only ONE's `R`, `Stars` and `Frame` primitives are ported.

**Avatar:** built from his own `/profile.jpeg`, downsampled to 48×48 at build time by a sharp script into `/public/avatar-pixel.png`, and shown at 96px with `image-rendering: pixelated`. The alt text is "Pixel portrait of Dharmaraj Aparadh".

### 4.3 Ink Home
The look is the same as today, in a single calm column of 640px; the hero stays full-bleed. It gets the shared sections above: thumbnails on project rows, a monochrome contribution grid, and a quote in Inter Tight. There is a little more vertical rhythm (96px between sections on desktop) and a clearer h2/h3 hierarchy.

---

## 5. Data layer: `lib/data/`
Every content read goes through this layer. ESLint `no-restricted-imports` blocks `@/data/*` and `@/lib/content` outside `lib/data/`.

| Function | Returns (zod schema → inferred type) | Source now | Source later |
|---|---|---|---|
| `getProfile()` | `Profile`: site info, socials, availability, quote | `data/site.ts` + Supabase `site_settings` | ONE `/api/public/profile` |
| `getProjects({featured?, category?})`, `getProject(slug)` | `Project[]`, `{project, body}` (adds `cover`, `coverAlt`, `links[]` with labels) | `content/projects/*.mdx` | ONE `projects` |
| `getExperience()`, `getEducation()`, `getCertifications()`, `getStack()` | typed arrays | `data/*.ts` | ONE |
| `getNow()` | `Now` (building, items, updated, availability) | Supabase with fallback to `data/now.ts` (today's `lib/now.ts`) | ONE |
| `getPosts()`, `getPost(slug)` | `Post[]` | `content/writing` | unchanged |
| `getStats()` | `{ contributions: ContributionCalendar \| null, shipped: Commit[], one: OneStats \| null }` | GitHub + ONE `/api/public-stats` | unchanged |

- Return types are the zod-inferred types, exported from `lib/data/schemas.ts`. `types/content.ts` re-exports them so the existing imports keep compiling. Bad MDX frontmatter fails the build with a clear message.
- **Contributions:** GitHub GraphQL `contributionsCollection` when `GITHUB_TOKEN` is set (it is set locally). Without a token it parses the public `github.com/users/dhrma-tech/contributions` fragment. Cached for 1 h; returns `null` on any failure, and the component then renders nothing (the silent fallback). It renders inside `<Suspense>` with a same-size skeleton, so there is no layout shift.
- **Live from ONE:** fetched on the server through `getStats().one`, with a 6 s timeout and ISR every 5 min. The parser and its tests come from d100ec2 unchanged. Server fetching removes the client request, the layout shift and the CSP `connect-src` entry. If `NEXT_PUBLIC_ONE_URL` is unset or ONE returns nothing, the result is `null` and the slot is hidden.

---

## 6. Motion spec (ONE names, ONE easing)
Shared easing tokens: `--ease-soft cubic-bezier(.22,1,.36,1)`, `--ease-std`, `--t-fast 150ms`, `--t-med 220ms`. The keyframes are ported from ONE `motion.css` under the same `one-*` names.

| Motion | Mode | Spec | Trigger |
|---|---|---|---|
| Mode / theme crossfade | both | View Transition, 220 ms `--ease-soft` | switch |
| Hero letter rise | Ink | existing `rise`, 20 ms/letter (CSS, visible on first paint) | load |
| Section enter | both | `one-rise` 480 ms, `.in-view-rise[data-seen]` | in view |
| Contribution settle | Pixel | `one-settle` 220 ms, `--i × 2ms` delay, today cell `one-today-pulse` | in view |
| Contribution fade | Ink | `one-fade` 200 ms, no stagger | in view |
| Index row march | Pixel | `one-march` 0.8 s linear on hover/focus | hover |
| Pill arrow nudge | Pixel | `one-nudge` 0.9 s | hover |
| Availability dot | Pixel | `one-ping` 2 s | load |
| Quote words | Pixel | `one-fade` 280 ms, +60 ms per word | in view |
| Banner loops | Pixel | `anim-twinkle/float/type/blink/glide/dash/tick/steam` | only while `[data-anim="on"]` (in view and tab visible, via `useAnimGate` ported from ONE) |
| Card hover | Pixel | border to `--border-strong`, translateY(-2px), `--t-fast` | hover |

**prefers-reduced-motion:**
- All loops off (`[class*="anim-"]`, ping, march, nudge).
- Settle, rise and quote animations become a 200 ms opacity fade.
- The View Transition is skipped.
- Smooth scroll is off.
- Only transform and opacity ever animate.

---

## 7. Fix list

### 7.1 heyalok flaws (§1), as implemented in Pixel
| # | Flaw | Concrete change |
|---|---|---|
| 1 | Narrow column, empty gutters | 12-col bento up to 1440px (§4.2), 6 cols on tablet, 1 col on phone, no decorative gutters |
| 2 | Empty GitHub section | Real contribution grid (§5) with skeleton, settle animation and silent fallback, plus a "N contributions in the last year" caption and a Less→More legend |
| 3 | Dead ⌘K hint | Working `CommandPalette`. The hint in the header is a real button |
| 4 | Experience with no substance | Org, role and dates on every row, preview on Home and full details on `/work`. The impact bullets come from `docs/content-update.json` in Prompt 2. This PR adds the `highlights[]` field and renders it when present |
| 5 | Thin projects | Every project gets a cover (§7.3), status, year, stack, Problem / What I built / Result, and named live and repo links ("Code: dhrma-tech/STEVE", never "Source") |
| 6 | Inconsistent IA | One name per page (§4.1), used everywhere |
| 7 | Gimmick overload | No game, books or tools. The banner is the only playful element, and every tile links to real content |
| 8 | Pixel font for dense text | Pixel fonts only for display and labels, Inter for body text at 16px minimum |
| 9 | Accessibility | Descriptive alt text, named links (`sr-only` "(opens in new tab)"), `aria-label` on icon buttons, visible focus rings (2px accent, 2px offset), reduced motion, no forced dark mode, AA contrast (§2) |
| 10 | SEO | Keep the Next metadata API, JSON-LD Person, OG images, sitemap. The same name everywhere ("Dharmaraj Aparadh", full legal name in JSON-LD) |
| 11 | No cloning | Original scene, avatar built from his own photo, `#FF4F00` accent, own copy. Primitives come from his own ONE repo |

### 7.2 Current-site bugs (§2), fixed in both modes
| Bug | Root cause | Fix |
|---|---|---|
| Hero name twice + alt leak | `<h1>` holds an `sr-only` name, two `aria-hidden` copies (desktop and mobile) and the photo's alt text, so text extraction reads "Dharmaraj Aparadh" 3× plus "Portrait of…" | One `<h1>` with the name as real text once. Layout is responsive through CSS, not two copies. The photo sits outside the `<h1>` with its own alt text |
| "Theme:" twice, no visible state | One `ThemeToggle` in the hero and one in the sticky clone. Before mount the label is blank spaces | A single `ThemeButton` in the header. The icon is chosen by CSS (`.dark`), so the server markup is already correct, and the `aria-label` names the target theme |
| Contact form shows bare labels, no submit text | The Gmail-compose form needs JS and renders half-styled without it | Form removed. Contact becomes `mailto:`, a "Copy email" button with a toast, socials and a resume link. Ask's "send this to Dharma" now opens `mailto:` with the question in the body |
| Cert logos with empty alt | `alt=""` on logos next to a name | `alt="{issuer} logo"` |
| Stock `favicon.ico` | create-next-app leftover | Deleted. A new `icon.svg` (pixel "D" on `#FF4F00`) and a generated `apple-icon.png` |
| Now 2026-10-16 vs footer 2026-11-30 | The footer showed the build date and Now showed the Supabase fallback date | Both read `getNow().updated`. The footer says "Now updated <date>" and links to `/now` |
| "Recently shipped" is Prettier commits | No filter | Drop conventional types `chore|style|format|ci|build|docs|test` and messages matching `/prettier|format|lint|typo|bump|merge/i`. Scan more repos so 5 real commits remain, with unit tests |
| Title glued to year ("ISC2026") | Adjacent inline spans with no whitespace, so `textContent` glues them | Explicit separator `<span aria-hidden> · </span>` plus `<time>` for the year, checked by a text-extraction test. Projects with one tag or no links also get named links and the full stack |

### 7.3 Project covers
- **copydogg:** live screenshot captured with Playwright from `copy-dogg.vercel.app`.
- **career-copilot, dstack, steve, vexor-ai:** existing architecture diagrams (light and dark).
- **rocky, voltic, counselpro, scanroll, ISC, gladiator-racing:** original SVG title cards (pixel art in Pixel, typographic in Ink). Real screenshots replace them later.
- **counselpro, gladiator-racing, ISC** have no Problem / What I built / Result sections. I'll draft short ones from their existing body text, marked `<!-- CONFIRM -->`.

---

## 8. Decisions taken by default (override at "go")
1. **Writing stays hidden** from the nav and palette until the first post exists. The `/writing` page still resolves.
2. **Next.js upgrade:** latest stable is **16.5.0** (from 14.2.35). This means React 19, async `params`, `next lint` removed (moving to ESLint 9 flat config), `middleware` renamed `proxy`, and `outputFileTracingIncludes` moving to the top level. I attempt it first as its own commit. If typecheck, lint, test and build don't pass after the official codemods and mechanical fixes only, I revert to 14.2.35 and tell you why.
3. **Tailwind stays on v3.** v4 is not needed for this work and adds risk.
4. **Quote block** uses your own line from the bio: "Mechatronics means I think in real systems, not just code." Marked CONFIRM in `data/site.ts`.
5. **Content refresh** (`docs/content-update.json`, Prompt 2) is **not** applied in this PR. The data layer gets the fields it needs (`highlights[]`, `coverAlt`, `links[]`).
6. **Screenshots:** full page, every route (11 case studies included) × {1440, 390} × 4 combinations, about 136 PNGs. If the folder goes over about 40 MB, case studies are taken at viewport height instead.
7. Ask stays on Home in both modes. It needs the shared Supabase DB, which is still paused (§2), so it shows its own "unavailable" state until then.

---

### Overrides from "go" (2026-12-03), these win over the defaults above
1. Ask renders **nothing** on Home when the DB is unavailable (no "unavailable" state).
2. The projects part of `docs/content-update.json` is applied in this PR as its own **last** commit: ONE, Cubicle, Bobby and Crabwalk added (Crabwalk's live link hidden), STEVE/ScanRoll/CopyDogg facts updated, featured order = `featuredOrder`. Experience, education and certifications wait for Prompt 2.
3. Screenshots: all go to a gitignored folder (`docs/screenshots/v3/all/`). Only Home + one case study × 4 combinations are committed.
4. Covers: real Playwright screenshots for every project with a live URL (copydogg, counselpro, cubicle, bobby). SVG title cards for the rest. This replaces §7.3.

### As built (deviations from the plan, 2026-12-03)
- **Theme is not React state during hydration.** The server can't know it, and the mismatch forced a re-render that cost about 1 s of TBT in Pixel. The theme icon is CSS-driven; only the lazy palette reads the theme.
- **Banner loops** start on the first interaction (pointer, key, scroll or touch), only while in view and the tab is visible. Only the large stars twinkle. ONE's `motion.css` puts `animation-play-state: paused` before the `animation` shorthand, which un-pauses the loops; the portfolio copy fixes the order.
- **Pixel fonts** use `font-display: optional` (no swap re-flow, so CLS 0). They are cached for the next view.
- **Contribution cells** are one HTML string (no per-cell hydration). The hero scroll fade is a CSS scroll-driven animation, and `framer-motion` was removed.
- **`content-visibility: auto`** applies to below-the-fold home sections and footers.
- **Case-study bodies** are unchanged. CounselPro, Gladiator Racing and ISC still lack Problem / What I built / Result; they need your copy (no body text was invented).
- **Lighthouse (mobile, local `next start`):** Ink 96–99, Pixel 97–99, CLS 0, A11y/BP/SEO 100. See `docs/lighthouse/`.

## 9. Tests
- **Unit (vitest):** `parseMode` (cookie, query, invalid values), commit filter, zod schemas over all MDX, contributions parser (GraphQL and HTML fixtures), the existing `one-stats` tests unchanged, and middleware rewrite/redirect cases.
- **E2E (Playwright + `@axe-core/playwright`, against `next start`):**
  - default is `data-mode="ink"` and no pixel font requests are made;
  - with cookie `mode=pixel`, the raw HTML (fetched with JS off) has `data-mode="pixel"` and the Pixel hero markup;
  - `?mode=pixel` beats cookie `ink`, sets the cookie, and later navigation stays in Pixel; `?mode=bogus` is ignored;
  - no-flash: with the `_next` JS delayed, `html` already has the right class and mode and the computed background matches the expected token;
  - keys `m` and `d` toggle and are ignored inside the Ask input; ⌘K/Ctrl+K opens the palette and Esc closes it with focus restored;
  - axe WCAG 2.1 AA with 0 violations on every page in all 4 combinations.
- **Scripts:** `test` runs vitest, `test:e2e` runs Playwright, `lighthouse` runs mobile Lighthouse on Home in both modes and saves to `docs/lighthouse/`.

---

## 10. Phase order (one commit or more each, all on `redesign/v3`)
| Phase | Work | Exit check |
|---|---|---|
| P1 | Next 16 upgrade attempt (decision 2), install Playwright, axe, `geist` | typecheck · lint · test · build |
| P2 | `lib/data/` with zod, imports migrated, lint rule, unit tests | same |
| P3 | Mode system: `[mode]` routes, middleware/proxy, cookie, head script, provider (next-themes removed), header with ModeSwitch + ThemeButton, keys, view transitions, CommandPalette, mode e2e tests | e2e mode/keys/no-flash green |
| P4 | Ink: §7.2 bug fixes, new pages (`/projects`, `/work`, `/now`, `/writing`), case-study layout, covers, footer date, light refresh | axe green for Ink light and dark |
| P5 | Pixel: `pixel-tokens.css`, fonts, frames, bento, banner scene, avatar, Hero/ProjectGrid/Footer variants, contribution grid, quote, motion | axe green in all 4 combinations |
| P6 | Performance: Lighthouse mobile ≥95 on Home in both modes, CLS 0 (fonts, banner, switch), bundle check that no Pixel code ships in Ink | reports saved |
| P7 | Screenshots to `docs/screenshots/v3/`, README update, final checks, PR (not merged) | all green |
