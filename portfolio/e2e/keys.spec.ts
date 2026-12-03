import { expect, test } from "@playwright/test";

test.describe("keyboard", () => {
  // These start from Ink (Sakura is the default) so m / the switch move to Sakura.
  test.beforeEach(async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "mode", value: "ink", url: baseURL! }]);
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("m toggles the mode and stores it", async ({ page, context }) => {
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-mode", "ink");
    await page.keyboard.press("m");
    await expect(html).toHaveAttribute("data-mode", "sakura");
    await expect(page.locator(".sk-bn-slot")).toHaveCount(1);
    expect((await context.cookies()).find((c) => c.name === "mode")?.value).toBe("sakura");
    await page.keyboard.press("m");
    await expect(html).toHaveAttribute("data-mode", "ink");
    await expect(page.locator(".sk-bn-slot")).toHaveCount(0);
  });

  test("d toggles the theme and stores it", async ({ page }) => {
    const html = page.locator("html");
    const before = (await html.getAttribute("class"))?.includes("dark") ? "dark" : "light";
    const after = before === "dark" ? "light" : "dark";
    await page.keyboard.press("d");
    await expect(html).toHaveClass(new RegExp(`\\b${after}\\b`));
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(after);
  });

  test("the segmented control switches mode and reports state", async ({ page }) => {
    const sakura = page.getByRole("radio", { name: "Sakura" });
    await sakura.click();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
    await expect(sakura).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("radio", { name: "Ink" })).toHaveAttribute("aria-checked", "false");
  });

  test("Ctrl+K opens the palette, typing does not trigger m/d, Esc closes and restores focus", async ({ page }) => {
    await page.getByRole("button", { name: /command palette/i }).focus();
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Search commands" })).toBeFocused();
    await page.keyboard.type("md");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "ink");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("button", { name: /command palette/i })).toBeFocused();
  });

  test("palette navigates to a project and can switch mode", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("combobox", { name: "Search commands" })).toBeFocused();
    await page.keyboard.type("steve");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/projects\/steve$/);
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("combobox", { name: "Search commands" })).toBeFocused();
    await page.keyboard.type("switch to sakura");
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "sakura");
  });
});

test("hero name appears exactly once in the text", async ({ page }) => {
  for (const mode of ["ink", "sakura"]) {
    await page.goto(`/?mode=${mode}`);
    const text = await page.locator("main").innerText();
    expect(text.match(/Dharmaraj Aparadh/g)?.length ?? 0).toBeLessThanOrEqual(2); // hero + quote attribution
    const h1 = await page.locator("h1").allTextContents();
    expect(h1).toHaveLength(1);
    expect(h1[0].replace(/\s+/g, " ").trim()).toBe("Dharmaraj Aparadh");
  }
});

test("project titles are never glued to their year", async ({ page }) => {
  await page.goto("/projects?mode=ink");
  const titles = await page.locator(".prow-title").allTextContents();
  expect(titles.length).toBeGreaterThan(0);
  for (const t of titles) expect(t).toMatch(/\S · \d{4}$/);
});

test("now building lists Crabwalk, Rocky linked to their case studies", async ({ page }) => {
  for (const mode of ["ink", "sakura"]) {
    await page.goto(`/?mode=${mode}`);
    const links = page.locator(".now-building-list a");
    await expect(links).toHaveCount(2);
    expect((await links.allTextContents()).map((t) => t.replace("→", "").trim())).toEqual(["Crabwalk", "Rocky"]);
    expect(await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")))).toEqual(["/projects/crabwalk", "/projects/rocky"]);
    await expect(page.locator(".now-building")).not.toContainText("STEVE");
  }
});

test("no stale 'Now updated' date when Now is the fallback", async ({ page }) => {
  // The test server has no reachable Supabase, so Now is the static fallback.
  for (const mode of ["ink", "sakura"]) {
    await page.goto(`/now?mode=${mode}`);
    await expect(page.locator("footer")).not.toContainText("Now updated");
    await expect(page.locator(".page-intro time")).toHaveCount(0);
    await expect(page.locator(".page-intro")).not.toContainText("Updated");
  }
});
