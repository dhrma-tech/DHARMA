import { describe, expect, it } from "vitest";
import {
  getCertifications,
  getEducation,
  getExperience,
  getPosts,
  getProfile,
  getProject,
  getProjects,
  getStack,
  projectLinks,
} from "@/lib/data";
import { fromContributionsHtml, fromGraphQL, isShippable } from "@/lib/data/github-parse";
import { ContributionCalendarSchema, ProjectSchema } from "@/lib/data/schemas";

describe("isShippable", () => {
  it.each([
    "chore: format with prettier",
    "style: run Prettier",
    "Format files",
    "ci: cache deps",
    "docs(readme): typo",
    "build!: bump next",
    "Merge branch 'main' into feat",
    "Merge pull request #3 from x/y",
    "fix lint",
    "",
  ])("drops %j", (m) => expect(isShippable(m)).toBe(false));

  it.each(["feat(now): Live from ONE widget", "Add sakura banner scene", "fix: hero alt leak", "perf: lazy palette"])(
    "keeps %j",
    (m) => expect(isShippable(m)).toBe(true)
  );
});

describe("fromContributionsHtml", () => {
  const td = (date: string, level: number, id: string) =>
    `<td tabindex="0" data-date="${date}" id="${id}" data-level="${level}" role="gridcell" class="ContributionCalendar-day"></td>`;
  const tip = (id: string, text: string) => `<tool-tip for="${id}" class="sr-only">${text}</tool-tip>`;
  // 2026-11-29 is a Sunday: two weeks, laid out row by row like GitHub does.
  const dates = Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(2026, 10, 29 + i)).toISOString().slice(0, 10));
  const html =
    `<h2 id="js-contribution-activity-description">\n  1,234\n  contributions\n    in the last year\n</h2><table>` +
    dates.map((d, i) => td(d, i % 5, `c-${i}`)).join("") +
    "</table>" +
    dates.map((d, i) => tip(`c-${i}`, i === 0 ? `No contributions on ${d}.` : `${i} contributions on ${d}.`)).join("");

  it("parses levels, counts and total into week columns", () => {
    const cal = fromContributionsHtml(html)!;
    expect(ContributionCalendarSchema.parse(cal)).toBeTruthy();
    expect(cal.total).toBe(1234);
    expect(cal.weeks).toHaveLength(2);
    expect(cal.weeks[0]).toHaveLength(7);
    expect(cal.weeks[0][0]).toEqual({ date: "2026-11-29", level: 0, count: 0 });
    expect(cal.weeks[1][2]).toEqual({ date: "2026-12-08", level: 4, count: 9 });
  });

  it("returns null on unrecognised markup", () => {
    expect(fromContributionsHtml("<html>rate limited</html>")).toBeNull();
  });
});

describe("fromGraphQL", () => {
  it("maps quartile enums to levels", () => {
    const cal = fromGraphQL({
      totalContributions: 3,
      weeks: [
        {
          contributionDays: [
            { date: "2026-11-29", contributionCount: 0, contributionLevel: "NONE" },
            { date: "2026-11-30", contributionCount: 3, contributionLevel: "FOURTH_QUARTILE" },
          ],
        },
      ],
    });
    expect(cal.weeks[0].map((d) => d.level)).toEqual([0, 4]);
  });
});

describe("projectLinks", () => {
  it("names every link after its target, never 'Source'", () => {
    expect(projectLinks({ live: "https://copy-dogg.vercel.app", repo: "https://github.com/dhrma-tech/CopyDogg" })).toEqual([
      { kind: "live", label: "Live: copy-dogg.vercel.app", href: "https://copy-dogg.vercel.app" },
      { kind: "repo", label: "Code: dhrma-tech/CopyDogg", href: "https://github.com/dhrma-tech/CopyDogg" },
    ]);
  });
});

describe("content validates", () => {
  it("ONE and Voltic are not on the site", () => {
    expect(getProject("one")).toBeNull();
    expect(getProject("voltic")).toBeNull();
  });

  it("every project has a thumbnail (screenshot or drawn cover)", () => {
    for (const p of getProjects()) {
      expect(p.cover, p.slug).toMatch(/^\/projects\/[a-z0-9-]+\/cover\.(jpg|webp)$/);
      expect(p.coverAlt, p.slug).toBeTruthy();
    }
  });

  it("every project MDX passes the schema and is sorted by order", () => {
    const projects = getProjects();
    expect(projects.length).toBeGreaterThan(0);
    for (const p of projects) expect(ProjectSchema.safeParse(p).success).toBe(true);
    const orders = projects.map((p) => p.order);
    expect([...orders].sort((a, b) => a - b)).toEqual(orders);
    expect(getProject(projects[0].slug)?.body.length).toBeGreaterThan(0);
    expect(getProject("does-not-exist")).toBeNull();
  });

  it("filters by featured and category", () => {
    expect(getProjects({ featured: true }).every((p) => p.featured)).toBe(true);
    expect(getProjects({ category: "AI" }).every((p) => p.category === "AI")).toBe(true);
  });

  it("profile uses one display name and keeps the legal name", () => {
    const p = getProfile();
    expect(p.name).toBe("Dharmaraj Aparadh");
    expect(p.legalName).toContain("Aparadh");
    expect(p.quote.text.length).toBeGreaterThan(0);
  });

  it("data files parse", () => {
    expect(getExperience().length).toBeGreaterThan(0);
    expect(getEducation().length).toBeGreaterThan(0);
    expect(getCertifications().length).toBeGreaterThan(0);
    expect(getStack().length).toBeGreaterThan(0);
    expect(Array.isArray(getPosts())).toBe(true);
  });
});

describe("now building + Now date", () => {
  it("nowBuilding is Crabwalk, Rocky in order, each with a case study", () => {
    const p = getProfile();
    expect(p.nowBuilding.map((b) => b.name)).toEqual(["Crabwalk", "Rocky"]);
    for (const b of p.nowBuilding) expect(getProject(b.slug)).not.toBeNull();
  });

  it("the fallback Now carries no date (never a stale 'updated')", async () => {
    // No Supabase env in unit tests → getNow() returns the static fallback.
    const { getNow } = await import("@/lib/data");
    const now = await getNow();
    expect(now.updated).toBeNull();
    expect(now.items.length).toBeGreaterThan(0);
  });
});
