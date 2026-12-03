// Design capture for the Sakura gap analysis (docs/04-sakura-gap.md).
// Measures a site (default: heyalok.com and our local Sakura build) with Playwright:
// screenshots per viewport/theme, computed styles per element type, @keyframes from the
// CSSOM, document.getAnimations() at load / +3 s / while scrolling / on hover, micro
// details (selection, scrollbar, focus ring, cursor, sticky header, 404) and videos.
// Output goes to docs/sakura-ref/ (gitignored): reference only, never shipped.
//   node scripts/capture-ref.mjs [--site ref|ours|both] [--out docs/sakura-ref]
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith("--") ? [...a, [v.slice(2), all[i + 1]]] : a), []));
const OUT = args.out ?? "docs/sakura-ref";
const SITES = {
  ref: { base: "https://heyalok.com", home: "/", setup: async () => {} },
  ours: {
    base: "http://localhost:3100",
    home: "/",
    setup: async (ctx) => ctx.addCookies([{ name: "mode", value: "sakura", url: "http://localhost:3100" }]),
  },
};
const which = args.site === "ref" ? ["ref"] : args.site === "ours" ? ["ours"] : ["ref", "ours"];
const VIEWPORTS = [1440, 1024, 390];

const STYLE_PROPS = [
  "font-family", "font-size", "font-weight", "line-height", "letter-spacing", "text-transform", "color", "background-color",
  "border-top-width", "border-top-style", "border-top-color", "border-radius", "padding-top", "padding-left", "margin-top",
  "box-shadow", "transition", "text-decoration-line", "text-underline-offset", "cursor", "opacity", "backdrop-filter",
];
const SELECTORS = {
  body: "body", h1: "h1", h2: "h2", h3: "h3", p: "main p", a: "main a", navLink: "header a, nav a", button: "button",
  kbd: "kbd", img: "main img", svg: "main svg", footer: "footer", header: "header", section: "main section",
  card: "main [class*=card], main article, main li", input: "input", code: "code",
};

async function measure(page) {
  return page.evaluate(({ STYLE_PROPS, SELECTORS }) => {
    const pick = (el) => {
      const cs = getComputedStyle(el);
      return Object.fromEntries(STYLE_PROPS.map((p) => [p, cs.getPropertyValue(p)]));
    };
    const styles = {};
    for (const [k, sel] of Object.entries(SELECTORS)) {
      const els = Array.from(document.querySelectorAll(sel)).filter((e) => e.getBoundingClientRect().width > 0).slice(0, 3);
      styles[k] = els.map((e) => ({ text: (e.textContent || "").trim().slice(0, 40), ...pick(e) }));
    }
    const keyframes = [];
    const rules = { selection: [], scrollbar: [], focus: [], cursor: new Set(), fontFaces: [] };
    for (const sheet of Array.from(document.styleSheets)) {
      let list;
      try { list = sheet.cssRules; } catch { continue; }
      const walk = (rs) => {
        for (const r of Array.from(rs)) {
          if (r instanceof CSSKeyframesRule) keyframes.push({ name: r.name, steps: Array.from(r.cssRules).map((k) => `${k.keyText}{${k.style.cssText}}`).join(" ").slice(0, 300) });
          else if (r instanceof CSSFontFaceRule) rules.fontFaces.push(r.style.getPropertyValue("font-family") + " " + r.style.getPropertyValue("font-weight") + " " + r.style.getPropertyValue("font-display"));
          else if (r.cssRules) walk(r.cssRules);
          else if (r.selectorText) {
            if (r.selectorText.includes("::selection")) rules.selection.push(r.cssText.slice(0, 200));
            if (/scrollbar/.test(r.selectorText)) rules.scrollbar.push(r.cssText.slice(0, 200));
            if (/focus-visible/.test(r.selectorText)) rules.focus.push(r.cssText.slice(0, 160));
            if (r.style?.cursor) rules.cursor.add(r.style.cursor);
          }
        }
      };
      walk(list);
    }
    const anims = document.getAnimations().map((a) => ({
      name: a.animationName ?? a.constructor.name,
      target: a.effect?.target ? `${a.effect.target.tagName.toLowerCase()}.${String(a.effect.target.className?.baseVal ?? a.effect.target.className).slice(0, 40)}` : "",
      dur: a.effect?.getTiming?.().duration,
      iter: a.effect?.getTiming?.().iterations,
      easing: a.effect?.getTiming?.().easing,
      state: a.playState,
    }));
    const html = document.documentElement;
    const header = document.querySelector("header");
    return {
      title: document.title,
      htmlClass: html.className,
      scrollWidth: html.scrollWidth,
      scrollHeight: html.scrollHeight,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      headerPos: header ? getComputedStyle(header).position : null,
      domNodes: document.querySelectorAll("*").length,
      images: Array.from(document.images).map((i) => ({ alt: i.alt, w: i.naturalWidth, src: i.currentSrc.split("/").pop()?.slice(0, 40) })).slice(0, 30),
      svgCount: document.querySelectorAll("svg").length,
      canvasCount: document.querySelectorAll("canvas").length,
      links: Array.from(document.querySelectorAll("a")).map((a) => ({ text: (a.textContent || a.getAttribute("aria-label") || "").trim().slice(0, 40), href: a.getAttribute("href") })),
      styles,
      keyframes,
      selection: rules.selection,
      scrollbar: rules.scrollbar,
      focusRules: rules.focus.slice(0, 10),
      cursors: Array.from(rules.cursor),
      fontFaces: Array.from(new Set(rules.fontFaces)).slice(0, 30),
      anims,
    };
  }, { STYLE_PROPS, SELECTORS });
}

const browser = await chromium.launch();
const summary = {};
for (const key of which) {
  const site = SITES[key];
  const dir = path.join(OUT, key);
  fs.mkdirSync(dir, { recursive: true });
  summary[key] = { pages: {} };

  // Discover internal pages from the home page.
  const probe = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await site.setup(probe);
  const pp = await probe.newPage();
  await pp.goto(site.base + site.home, { waitUntil: "networkidle", timeout: 60000 });
  const internal = await pp.evaluate((base) => {
    const set = new Set(["/"]);
    for (const a of Array.from(document.querySelectorAll("a[href]"))) {
      try {
        const u = new URL(a.getAttribute("href"), location.href);
        if (u.origin === new URL(base).origin && !/\.(pdf|png|jpg|xml|txt)$/i.test(u.pathname)) set.add(u.pathname.replace(/\/$/, "") || "/");
      } catch {}
    }
    return Array.from(set).slice(0, 14);
  }, site.base);
  await probe.close();
  summary[key].internal = internal;

  for (const route of [...internal, "/this-page-does-not-exist"]) {
    const slug = route === "/" ? "home" : route.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
    for (const vw of VIEWPORTS) {
      for (const theme of ["light", "dark"]) {
        // Detailed measurements only on Home at 1440; screenshots everywhere (resumable).
        const shot = path.join(dir, `${slug}-${vw}-${theme}.png`);
        if (fs.existsSync(shot) && !(route === "/" && vw === 1440)) continue;
        const ctx = await browser.newContext({ viewport: { width: vw, height: vw < 600 ? 844 : 900 }, colorScheme: theme });
        await site.setup(ctx);
        if (key === "ours") await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
        const page = await ctx.newPage();
        try {
          await page.goto(site.base + route, { waitUntil: "networkidle", timeout: 60000 });
        } catch {
          await ctx.close();
          continue;
        }
        if (key === "ref") {
          // heyalok toggles theme with the d key; match the requested theme.
          const isDark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
          if ((theme === "dark") !== isDark) {
            await page.keyboard.press("d");
            await page.waitForTimeout(400);
          }
        }
        await page.waitForTimeout(1200);
        await page.screenshot({ path: path.join(dir, `${slug}-${vw}-${theme}.png`), fullPage: true });
        if (route === "/" && vw === 1440) {
          const m0 = await measure(page);
          await page.waitForTimeout(3000);
          const m3 = await measure(page);
          // While scrolling.
          await page.mouse.wheel(0, 900);
          await page.waitForTimeout(250);
          const scrollAnims = await page.evaluate(() => document.getAnimations().length);
          const headerAfterScroll = await page.evaluate(() => {
            const h = document.querySelector("header");
            if (!h) return null;
            const r = h.getBoundingClientRect();
            return { top: r.top, bg: getComputedStyle(h).backgroundColor, shadow: getComputedStyle(h).boxShadow };
          });
          await page.mouse.wheel(0, -900);
          // Hover each interactive element (first 25) and record style deltas.
          const hovers = [];
          const handles = await page.$$("main a, main button, header a, header button");
          for (const h of handles.slice(0, 25)) {
            try {
              const before = await h.evaluate((e) => { const c = getComputedStyle(e); return { color: c.color, bg: c.backgroundColor, td: c.textDecorationLine, tf: c.transform, bc: c.borderColor, cursor: c.cursor }; });
              await h.hover({ timeout: 1500 });
              await page.waitForTimeout(220);
              const after = await h.evaluate((e) => { const c = getComputedStyle(e); return { color: c.color, bg: c.backgroundColor, td: c.textDecorationLine, tf: c.transform, bc: c.borderColor, cursor: c.cursor, text: (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30), anims: document.getAnimations().length }; });
              hovers.push({ before, after });
            } catch {}
          }
          // Focus ring on first focusable.
          await page.keyboard.press("Tab");
          await page.keyboard.press("Tab");
          const focus = await page.evaluate(() => { const e = document.activeElement; if (!e) return null; const c = getComputedStyle(e); return { el: e.tagName, outline: c.outline, outlineOffset: c.outlineOffset, boxShadow: c.boxShadow }; });
          // Cmd/Ctrl+K.
          await page.keyboard.press("Control+k");
          await page.waitForTimeout(500);
          const palette = await page.evaluate(() => ({ dialogs: document.querySelectorAll('[role="dialog"], dialog[open]').length, inputs: Array.from(document.querySelectorAll('[role="dialog"] input, dialog input')).length }));
          await page.screenshot({ path: path.join(dir, `home-1440-${theme}-cmdk.png`) });
          await page.keyboard.press("Escape");
          summary[key].pages[`home-${theme}`] = { load: m0, after3s: { anims: m3.anims.length, running: m3.anims.filter((a) => a.state === "running").length }, scrollAnims, headerAfterScroll, hovers, focus, palette };
        } else {
          summary[key].pages[`${slug}-${vw}-${theme}`] = { scrollWidth: await page.evaluate(() => document.documentElement.scrollWidth), title: await page.title() };
        }
        await ctx.close();
      }
    }
  }

  fs.writeFileSync(path.join(OUT, `summary-${key}.json`), JSON.stringify(summary[key], null, 1));
  // Video: first load, slow scroll, hovers, theme toggle, Cmd+K (1440, dark).
  if (fs.readdirSync(dir).some((f) => f.endsWith(".webm"))) continue;
  const vctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark", recordVideo: { dir, size: { width: 1440, height: 900 } } });
  await site.setup(vctx);
  const vp = await vctx.newPage();
  await vp.goto(site.base + site.home, { waitUntil: "networkidle", timeout: 60000 });
  await vp.waitForTimeout(2500);
  for (let y = 0; y < 5000; y += 120) {
    await vp.mouse.wheel(0, 120);
    await vp.waitForTimeout(60);
  }
  await vp.mouse.wheel(0, -6000);
  for (const h of (await vp.$$("main a, header a, header button")).slice(0, 12)) {
    try { await h.hover({ timeout: 1000 }); await vp.waitForTimeout(250); } catch {}
  }
  await vp.keyboard.press("d");
  await vp.waitForTimeout(800);
  await vp.keyboard.press("d");
  await vp.waitForTimeout(800);
  await vp.keyboard.press("Control+k");
  await vp.waitForTimeout(1000);
  await vp.keyboard.press("Escape");
  await vctx.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 1));
console.log("captured", Object.keys(summary).map((k) => `${k}: ${summary[k].internal?.length ?? 0} pages`).join(", "));
