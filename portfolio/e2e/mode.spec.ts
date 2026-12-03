import { expect, test, type Page } from "@playwright/test";

const pixelFontUrls = (page: Page) =>
  page.evaluate(() => {
    const urls: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of Array.from(rules)) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        const family = rule.style.getPropertyValue("font-family");
        if (!/pixel/i.test(family)) continue;
        for (const m of rule.style.getPropertyValue("src").matchAll(/url\("?([^")]+)"?\)/g)) urls.push(new URL(m[1], location.href).pathname);
      }
    }
    return urls;
  });

test.describe("display mode", () => {
  test("defaults to Ink and never downloads Pixel fonts", async ({ page }) => {
    const fonts: string[] = [];
    page.on("request", (r) => {
      if (r.resourceType() === "font") fonts.push(new URL(r.url()).pathname);
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "ink");
    const pixel = await pixelFontUrls(page);
    expect(pixel.length).toBeGreaterThan(0);
    expect(fonts.filter((f) => pixel.includes(f))).toEqual([]);
    // No banner scene in Ink.
    await expect(page.locator(".banner")).toHaveCount(0);
  });

  test("server renders the cookie's mode (raw HTML, no JS)", async ({ request }) => {
    const ink = await (await request.get("/", { headers: { cookie: "mode=ink" } })).text();
    expect(ink).toMatch(/<html[^>]*data-mode="ink"/);
    const pixel = await (await request.get("/projects", { headers: { cookie: "mode=pixel" } })).text();
    expect(pixel).toMatch(/<html[^>]*data-mode="pixel"/);
    expect(pixel).toContain('class="bento"');
  });

  test("?mode= overrides the cookie, is stored, and sticks for later clicks", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "mode", value: "ink", url: baseURL! }]);
    await page.goto("/?mode=pixel");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "pixel");
    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name === "mode")?.value).toBe("pixel");
    await page.goto("/work");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "pixel");
  });

  test("invalid ?mode= is ignored", async ({ page }) => {
    await page.goto("/?mode=neon");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "ink");
  });

  test("prefixed URLs redirect to the clean URL", async ({ page }) => {
    await page.goto("/pixel/work");
    await expect(page).toHaveURL(/\/work\?mode=pixel$/);
    await expect(page.locator("html")).toHaveAttribute("data-mode", "pixel");
  });

  test("unknown paths 404 in the current mode", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "mode", value: "pixel", url: baseURL! }]);
    const res = await page.goto("/does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("data-mode", "pixel");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  });
});

test.describe("no flash on first paint", () => {
  // Block all Next/React JS: what's left is server HTML + the inline head script.
  test.beforeEach(async ({ page }) => {
    await page.route(/\/_next\/static\/chunks\/.*\.js$/, (route) => route.abort());
  });

  for (const c of [
    { mode: "ink", scheme: "dark", stored: null, cls: "dark", bg: "rgb(10, 10, 10)" },
    { mode: "ink", scheme: "light", stored: null, cls: "light", bg: "rgb(250, 250, 249)" },
    { mode: "pixel", scheme: "light", stored: null, cls: "dark", bg: "rgb(0, 0, 0)" },
    { mode: "pixel", scheme: "dark", stored: "light", cls: "light", bg: "rgb(248, 240, 250)" },
  ] as const) {
    test(`${c.mode}, OS ${c.scheme}, stored ${c.stored ?? "none"} → ${c.cls}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ colorScheme: c.scheme });
      await context.addCookies([{ name: "mode", value: c.mode, url: baseURL! }]);
      if (c.stored) await context.addInitScript((t) => localStorage.setItem("theme", t), c.stored);
      const page = await context.newPage();
      await page.route(/\/_next\/static\/chunks\/.*\.js$/, (route) => route.abort());
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const html = page.locator("html");
      await expect(html).toHaveAttribute("data-mode", c.mode);
      await expect(html).toHaveClass(new RegExp(`\\b${c.cls}\\b`));
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(c.bg);
      await context.close();
    });
  }

  test("head script corrects a stale cached mode before paint", async ({ page }) => {
    // Server says ink (no cookie), URL asks for pixel: the script must flip the attribute.
    await page.goto("/?mode=pixel", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-mode", "pixel");
  });
});
