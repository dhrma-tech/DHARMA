// Captures a real screenshot of each live project as its cover:
//   node scripts/capture-covers.mjs            (every project whose frontmatter has `live:`)
//   node scripts/capture-covers.mjs copydogg   (only these slugs)
// Writes public/projects/<slug>/cover.jpg (1280×800). Add `cover:` to the MDX afterwards.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import sharp from "sharp";

const only = process.argv.slice(2);
const targets = fs
  .readdirSync("content/projects")
  .filter((f) => f.endsWith(".mdx"))
  .map((f) => ({ slug: f.replace(/\.mdx$/, ""), live: matter(fs.readFileSync(path.join("content/projects", f), "utf8")).data.live }))
  .filter((t) => t.live && (only.length === 0 || only.includes(t.slug)));

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
for (const { slug, live } of targets) {
  const page = await context.newPage();
  try {
    await page.goto(live, { waitUntil: "networkidle", timeout: 45_000 });
    await page.waitForTimeout(1500);
    const png = await page.screenshot({ type: "png" });
    const dir = path.join("public", "projects", slug);
    fs.mkdirSync(dir, { recursive: true });
    await sharp(png).resize(1280, 800).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(dir, "cover.jpg"));
    console.log(`ok   ${slug}  ${live}`);
  } catch (err) {
    console.log(`fail ${slug}  ${live}  ${err.message.split("\n")[0]}`);
  } finally {
    await page.close();
  }
}
await browser.close();
