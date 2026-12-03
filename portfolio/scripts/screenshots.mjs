// Full-page screenshots of every page in all 4 combinations (ink|sakura × light|dark)
// at 1440 and 390 px. Needs a running server (default http://localhost:3100).
//   node scripts/screenshots.mjs [--base URL] [--out DIR] [--only home,projects] [--modes ink,sakura] [--themes light,dark] [--widths 1440,390]
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), [])
);
const BASE = args.base ?? "http://localhost:3100";
const OUT = args.out ?? "docs/screenshots/v3/all";
const MODES = (args.modes ?? "ink,sakura").split(",");
const SEASON = args.season;
const THEMES = (args.themes ?? "light,dark").split(",");
const WIDTHS = (args.widths ?? "1440,390").split(",").map(Number);

const projectSlugs = fs
  .readdirSync("content/projects")
  .filter((f) => f.endsWith(".mdx"))
  .map((f) => f.replace(/\.mdx$/, ""));
let pages = [
  ["home", "/"],
  ["projects", "/projects"],
  ["work", "/work"],
  ["writing", "/writing"],
  ["about", "/about"],
  ["now", "/now"],
  ...projectSlugs.map((s) => [`project-${s}`, `/projects/${s}`]),
];
if (args.only) pages = pages.filter(([name]) => args.only.split(",").includes(name));

const browser = await chromium.launch();
for (const mode of MODES) {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width, height: width < 600 ? 844 : 900 },
        deviceScaleFactor: width < 600 ? 2 : 1,
        reducedMotion: "reduce",
        colorScheme: theme,
      });
      await context.addCookies([{ name: "mode", value: mode, url: BASE }]);
      await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
      // Screenshots show the steady state, not the first-visit hints.
      await context.addInitScript(() => localStorage.setItem("sakura-hints-seen", "1"));
      if (SEASON) await context.addInitScript((se) => localStorage.setItem("sakura-season", se), SEASON);
      const page = await context.newPage();
      for (const [name, url] of pages) {
        await page.goto(BASE + url, { waitUntil: "networkidle" });
        // Sakura art loads lazily after first paint: wait for it.
        if (mode === "sakura") await page.waitForSelector("html[data-art=\"on\"]", { timeout: 6000 }).catch(() => {});
        // Full-page captures must paint offscreen sections that content-visibility skips.
        await page.addStyleTag({ content: "*{content-visibility:visible!important}" });
        // Trigger in-view entrances, then return to the top.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 600) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 40));
          }
          window.scrollTo(0, 0);
          document.querySelectorAll(".in-view").forEach((el) => el.setAttribute("data-seen", "1"));
          document.querySelectorAll("[data-reveal]").forEach((el) => el.setAttribute("data-reveal", "seen"));
        });
        await page.waitForTimeout(mode === "sakura" ? 900 : 400);
        const dir = path.join(OUT, `${mode}-${theme}`);
        fs.mkdirSync(dir, { recursive: true });
        await page.screenshot({ path: path.join(dir, `${name}-${width}.png`), fullPage: true });
        process.stdout.write(".");
      }
      await context.close();
    }
  }
}
await browser.close();
console.log(`\nsaved to ${OUT}`);
