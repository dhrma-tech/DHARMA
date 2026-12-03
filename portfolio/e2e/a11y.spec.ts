import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/projects", "/projects/steve", "/projects/copydogg", "/work", "/writing", "/about", "/now"];
const COMBOS = [
  { mode: "ink", theme: "light" },
  { mode: "ink", theme: "dark" },
  { mode: "sakura", theme: "light" },
  { mode: "sakura", theme: "dark" },
] as const;

for (const { mode, theme } of COMBOS) {
  test.describe(`axe: ${mode} × ${theme}`, () => {
    test.use({ reducedMotion: "reduce" });
    for (const path of PAGES) {
      test(path, async ({ page, context, baseURL }) => {
        await context.addCookies([{ name: "mode", value: mode, url: baseURL! }]);
        await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        // Reveal in-view content so contrast is checked on what people see.
        await page.evaluate(() => document.querySelectorAll(".in-view").forEach((el) => el.setAttribute("data-seen", "1")));
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(", ")}`);
        expect(summary, summary.join("\n")).toEqual([]);
      });
    }
  });
}
