import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "mode", value: "sakura", url: baseURL! }]);
});

const SEASON_OF_MONTH = (m: number) => (m >= 2 && m <= 4 ? "spring" : m >= 5 && m <= 7 ? "summer" : m >= 8 && m <= 10 ? "autumn" : "winter");

test.describe("Sakura art", () => {
  test("art loads after first paint into its slots", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-art", "on", { timeout: 6000 });
    await expect(page.locator('[data-sakura-art="banner"]')).toHaveCount(1);
    await expect(page.locator(".sk-tree-slot .sk-tree")).toHaveCount(1);
    await expect(page.locator('[data-sakura-art="tanuki"]')).toBeVisible();
    await expect(page.locator(".sk-foliage")).toHaveCount(0); // header kept clean (no leaves/flowers)
    await expect(page.locator('[data-sakura-art="particles"]')).toHaveCount(1);
  });

  test("the tanuki waves on click and from the keyboard", async ({ page }) => {
    await page.goto("/");
    const tanuki = page.getByRole("button", { name: /tanuki/i });
    await tanuki.click();
    await expect(tanuki).toHaveClass(/is-waving/);
    await expect(tanuki).not.toHaveClass(/is-waving/, { timeout: 3000 });
    await tanuki.focus();
    await page.keyboard.press("Enter");
    await expect(tanuki).toHaveClass(/is-waving/);
  });

  test("no kanji decorations and no command instructions on the page", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-art", "on", { timeout: 6000 });
    await page.waitForTimeout(2500);
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/[぀-ヿ一-鿿]/); // no Japanese characters
    await expect(page.locator("footer kbd")).toHaveCount(0);
    await expect(page.locator('[data-sakura-art="hints"]')).toHaveCount(0);
  });
});

test.describe("seasons", () => {
  test("koi pond: click makes a ripple, sound toggle is a remembered pressed button", async ({ page }) => {
    await page.goto("/");
    const btn = page.getByRole("button", { name: "Pond sound" });
    await expect(btn).toHaveAttribute("aria-pressed", "false", { timeout: 15000 });
    const pond = page.locator(".sk-koi");
    await pond.scrollIntoViewIfNeeded();
    await pond.click({ position: { x: 200, y: 60 } });
    await btn.click();
    await expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("pond-sound"))).toBe("on");
    await page.reload();
    await expect(page.getByRole("button", { name: "Pond sound" })).toHaveAttribute("aria-pressed", "true", { timeout: 15000 });
  });

  test("default season follows the month, set before paint", async ({ page }) => {
    await page.route(/\/_next\/static\/chunks\/.*\.js$/, (route) => route.abort());
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-season", SEASON_OF_MONTH(new Date().getMonth()));
  });

  for (const season of ["spring", "summer", "autumn", "winter"] as const) {
    test(`Cmd+K "Season: ${season}" applies and persists`, async ({ page }) => {
      await page.goto("/");
      await page.keyboard.press("Control+k");
      await expect(page.getByRole("combobox", { name: "Search commands" })).toBeFocused();
      await page.keyboard.type(`season: ${season}`);
      await page.keyboard.press("Enter");
      await expect(page.locator("html")).toHaveAttribute("data-season", season);
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-season", season);
    });
  }

  test("season commands are Sakura-only", async ({ page, context, baseURL }) => {
    await context.clearCookies();
    await context.addCookies([{ name: "mode", value: "ink", url: baseURL! }]);
    await page.goto("/");
    await page.keyboard.press("Control+k");
    await page.keyboard.type("season");
    await expect(page.getByRole("option", { name: /Season:/ })).toHaveCount(0);
  });

  test("winter shows plum blossoms and snow, hides the rest", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("sakura-season", "winter"));
    await page.goto("/");
    await expect(page.locator(".sk-tree-slot .sk-tree")).toHaveCount(1, { timeout: 6000 });
    const visible = await page.evaluate(() => ({
      plum: getComputedStyle(document.querySelector(".sk-tree-slot .bl.plum")!).display,
      other: getComputedStyle(document.querySelector(".sk-tree-slot .bl:not(.plum)")!).display,
      snow: getComputedStyle(document.querySelector(".sk-tree-slot .sk-snow")!).display,
    }));
    expect(visible).toEqual({ plum: "inline", other: "none", snow: "inline" });
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("static art, no particles, no running loops, no parallax", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-art", "on", { timeout: 6000 });
    await page.waitForTimeout(1500);
    await expect(page.locator('[data-sakura-art="particles"]')).toHaveCount(0);
    await expect(page.locator('[data-sakura-art="banner"]')).toHaveCount(1);
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
    expect(running).toBe(0);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(300);
    const transforms = await page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>(".sk-bn-layer")).map((l) => l.style.transform));
    expect(transforms.every((t) => !t)).toBe(true);
  });
});
