// Mobile Lighthouse for Home in both modes. Needs a running server (default :3100).
//   node scripts/lighthouse.mjs [--base URL] [--out DIR]
// Uses Playwright's Chromium, so no separate Chrome install is needed.
import { chromium } from "@playwright/test";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith("--") ? [...a, [v.slice(2), all[i + 1]]] : a), []));
const BASE = args.base ?? "http://localhost:3100";
const OUT = args.out ?? "docs/lighthouse";
fs.mkdirSync(OUT, { recursive: true });

const summary = [];
// A fresh Chrome per mode: a second run in the same browser measured consistently slower.
for (const mode of (args.modes ?? "ink,sakura").split(",")) {
  const chrome = await launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox"] });
  try {
    const url = `${BASE}/?mode=${mode}`;
    const result = await lighthouse(url, { port: chrome.port, output: ["html", "json"], logLevel: "error", formFactor: "mobile" });
    const [html, json] = result.report;
    fs.writeFileSync(path.join(OUT, `home-${mode}-mobile.html`), html);
    fs.writeFileSync(path.join(OUT, `home-${mode}-mobile.json`), json);
    const c = result.lhr.categories;
    const a = result.lhr.audits;
    const row = {
      mode,
      performance: Math.round(c.performance.score * 100),
      accessibility: Math.round(c.accessibility.score * 100),
      bestPractices: Math.round(c["best-practices"].score * 100),
      seo: Math.round(c.seo.score * 100),
      LCP: a["largest-contentful-paint"].displayValue,
      CLS: a["cumulative-layout-shift"].displayValue,
      TBT: a["total-blocking-time"].displayValue,
    };
    summary.push(row);
    console.log(JSON.stringify(row));
  } finally {
    await chrome.kill();
  }
}
fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
