// Captures a real screenshot of each live project as its cover:
//   node scripts/capture-covers.mjs            (every project whose frontmatter has `live:`)
//   node scripts/capture-covers.mjs copydogg   (only these slugs)
//   node scripts/capture-covers.mjs one=http://localhost:4173/ --viewport 1280x800
//        (slug=url captures a URL that isn't in the frontmatter, e.g. a local-only app)
// Writes public/projects/<slug>/cover.jpg (1280×800, dark colour scheme). Add `cover:` to the MDX afterwards.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import sharp from "sharp";

const argv = process.argv.slice(2);
const vpAt = argv.indexOf("--viewport");
const [vw, vh] = (vpAt >= 0 ? argv.splice(vpAt, 2)[1] : "1440x900").split("x").map(Number);
const overrides = Object.fromEntries(argv.filter((a) => a.includes("=")).map((a) => [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)]));
const only = argv.map((a) => (a.includes("=") ? a.slice(0, a.indexOf("=")) : a));

const targets = fs
  .readdirSync("content/projects")
  .filter((f) => f.endsWith(".mdx"))
  .map((f) => {
    const slug = f.replace(/\.mdx$/, "");
    return { slug, live: overrides[slug] ?? matter(fs.readFileSync(path.join("content/projects", f), "utf8")).data.live };
  })
  .filter((t) => t.live && (only.length === 0 || only.includes(t.slug)));

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: vw, height: vh }, colorScheme: "dark" });
for (const { slug, live } of targets) {
  const page = await context.newPage();
  try {
    await page.goto(live, { waitUntil: "networkidle", timeout: 45_000 });
    await page.waitForTimeout(1500);
    const png = await page.screenshot({ type: "png" });
    const dir = path.join("public", "projects", slug);
    fs.mkdirSync(dir, { recursive: true });
    await sharp(png).resize(1280, 800).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(dir, "cover.jpg"));
    console.log(`ok   ${slug}  ${live}  (${vw}x${vh})`);
  } catch (err) {
    console.log(`fail ${slug}  ${live}  ${err.message.split("\n")[0]}`);
  } finally {
    await page.close();
  }
}
await browser.close();
