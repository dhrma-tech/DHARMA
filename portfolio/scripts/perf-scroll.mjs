// Scroll performance check: records a Chrome performance trace while Home is scrolled
// top-to-bottom and back (art running), and measures frame times with rAF.
//   node scripts/perf-scroll.mjs [--base URL] [--mode sakura|ink] [--out docs/sakura/perf.json]
// Target: 60 fps on a mid laptop (no CPU throttling): p95 frame <= 20 ms, few long frames.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith("--") ? [...a, [v.slice(2), all[i + 1]]] : a), []));
const BASE = args.base ?? "http://localhost:3100";
const OUT = args.out ?? "docs/sakura/perf.json";
const modes = (args.mode ?? "sakura,ink").split(",");

const browser = await chromium.launch();
const results = {};
for (const mode of modes) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addCookies([{ name: "mode", value: mode, url: BASE }]);
  await ctx.addInitScript(() => localStorage.setItem("sakura-hints-seen", "1"));
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  if (mode === "sakura") await page.waitForSelector('html[data-art="on"]', { timeout: 8000 });
  await page.waitForTimeout(2500); // every art piece mounted, loops running
  const tracePath = path.join("docs/sakura-ref", `scroll-trace-${mode}.json`);
  fs.mkdirSync(path.dirname(tracePath), { recursive: true });
  await browser.startTracing(page, { path: tracePath, categories: ["devtools.timeline", "disabled-by-default-devtools.timeline.frame"] });
  const frames = await page.evaluate(
    () =>
      new Promise((resolve) => {
        // Down to the bottom and back up. The page height changes as content-visibility
        // sections render, so "bottom" = scrolling stopped moving; hard cap 40 s.
        const times = [];
        let last = performance.now();
        const t0 = last;
        let dir = 1;
        let still = 0;
        let prevY = -1;
        const step = (t) => {
          times.push(t - last);
          last = t;
          window.scrollBy(0, dir * 14); // ~840 px/s at 60 fps
          still = Math.abs(scrollY - prevY) < 1 ? still + 1 : 0;
          prevY = scrollY;
          if (dir === 1 && still > 8) {
            dir = -1;
            still = 0;
          } else if ((dir === -1 && scrollY <= 0) || t - t0 > 40000) return resolve(times.slice(2));
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      })
  );
  await browser.stopTracing();
  const sorted = [...frames].sort((a, b) => a - b);
  const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
  const avg = frames.reduce((s, x) => s + x, 0) / frames.length;
  results[mode] = {
    frames: frames.length,
    avgFps: +(1000 / avg).toFixed(1),
    p50ms: +pct(0.5).toFixed(1),
    p95ms: +pct(0.95).toFixed(1),
    p99ms: +pct(0.99).toFixed(1),
    over33ms: frames.filter((f) => f > 33.4).length,
    trace: tracePath,
  };
  console.log(mode, JSON.stringify(results[mode]));
  await ctx.close();
}
await browser.close();
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ measuredAt: new Date().toISOString(), viewport: "1440x900", cpuThrottle: "none", results }, null, 2) + "\n");
