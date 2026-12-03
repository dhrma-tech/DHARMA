import { expect, test } from "@playwright/test";

test.describe("display mode", () => {
  test("defaults to Sakura", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
    await expect(page.locator("html")).toHaveAttribute("data-art", "on", { timeout: 6000 });
  });

  test("Ink never loads Sakura art", async ({ page }) => {
    await page.goto("/?mode=ink");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2000); // past the art idle start
    await expect(page.locator("html")).toHaveAttribute("data-mode", "ink");
    await expect(page.locator("[data-sakura-art]")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __sakuraArt?: boolean }).__sakuraArt ?? false)).toBe(false);
  });

  test("legacy ?mode=pixel and a pixel cookie still open Sakura", async ({ page, context, baseURL }) => {
    await page.goto("/work?mode=pixel");
    await expect(page).toHaveURL(/\/work\?mode=sakura$/);
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
    await context.clearCookies();
    await context.addCookies([{ name: "mode", value: "pixel", url: baseURL! }]);
    await page.goto("/about");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
    expect((await context.cookies()).find((c) => c.name === "mode")?.value).toBe("sakura");
  });

  test("server renders the cookie's mode (raw HTML, no JS)", async ({ request }) => {
    const ink = await (await request.get("/", { headers: { cookie: "mode=ink" } })).text();
    expect(ink).toMatch(/<html[^>]*data-mode="ink"/);
    const sakura = await (await request.get("/projects", { headers: { cookie: "mode=sakura" } })).text();
    expect(sakura).toMatch(/<html[^>]*data-mode="sakura"/);
    expect(sakura).toContain('class="bento"');
  });

  test("?mode= overrides the cookie, is stored, and sticks for later clicks", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "mode", value: "ink", url: baseURL! }]);
    await page.goto("/?mode=sakura");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name === "mode")?.value).toBe("sakura");
    await page.goto("/work");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
  });

  test("invalid ?mode= is ignored", async ({ page }) => {
    await page.goto("/?mode=neon");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
  });

  test("prefixed URLs redirect to the clean URL", async ({ page }) => {
    await page.goto("/sakura/work");
    await expect(page).toHaveURL(/\/work\?mode=sakura$/);
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
  });

  test("unknown paths 404 in the current mode", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "mode", value: "sakura", url: baseURL! }]);
    const res = await page.goto("/does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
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
    { mode: "sakura", scheme: "light", stored: null, cls: "dark", bg: "rgb(0, 0, 0)" },
    { mode: "sakura", scheme: "dark", stored: "light", cls: "light", bg: "rgb(248, 240, 250)" },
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
    // URL asks for ink; the attribute must be ink before any JS runs.
    await page.route(/\/_next\/static\/chunks\/.*\.js$/, (route) => route.abort());
    await page.goto("/?mode=ink", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-mode", "ink");
  });
});
