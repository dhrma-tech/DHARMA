import { describe, expect, it } from "vitest";
import { SEASON_SCRIPT, parseSeasonChoice, resolveSeason, seasonForMonth } from "@/lib/season";
import { CORNER_BRANCH, TREE } from "@/components/sakura/art/tree-data";
import { buildPaletteItems } from "@/lib/palette";

describe("seasons", () => {
  it("maps months to seasons", () => {
    expect([0, 1, 2, 4, 5, 7, 8, 10, 11].map(seasonForMonth)).toEqual([
      "winter",
      "winter",
      "spring",
      "spring",
      "summer",
      "summer",
      "autumn",
      "autumn",
      "winter",
    ]);
  });

  it("an explicit choice wins over the month; anything else is auto", () => {
    expect(resolveSeason("summer", new Date(2026, 11, 3))).toBe("summer");
    expect(resolveSeason("auto", new Date(2026, 3, 1))).toBe("spring");
    expect(parseSeasonChoice("autumn")).toBe("autumn");
    expect(parseSeasonChoice("monsoon")).toBe("auto");
    expect(parseSeasonChoice(null)).toBe("auto");
  });

  it("the head-script snippet stays small", () => {
    expect(SEASON_SCRIPT.length).toBeLessThan(400);
  });
});

describe("generated tree", () => {
  it("has a trunk and five swaying boughs with blossoms, snow and plums", () => {
    expect(TREE.layers.map((l) => l.id)).toEqual(["trunk", "b1", "b2", "b3", "b4", "b5"]);
    const blossoms = TREE.layers.reduce((s, l) => s + l.blossoms, 0);
    expect(blossoms).toBeGreaterThan(300);
    expect(blossoms).toBeLessThan(900); // budget: keep the art chunk small
    expect(TREE.layers.some((l) => l.svg.includes('class="sk-snow"'))).toBe(true);
    expect(TREE.layers.some((l) => l.svg.includes(" plum"))).toBe(true);
    expect(CORNER_BRANCH.layers.length).toBeGreaterThan(0);
  });

  it("is deterministic markup only (no scripts or event handlers)", () => {
    for (const l of [...TREE.layers, ...CORNER_BRANCH.layers]) expect(l.svg).not.toMatch(/<script|on\w+=/i);
  });
});

describe("palette", () => {
  it("offers the five season commands, Sakura-only", async () => {
    const seasons = (await buildPaletteItems({ hasWriting: false })).filter((i) => i.action.type === "season");
    expect(seasons.map((s) => s.label)).toEqual(["Season: auto", "Season: spring", "Season: summer", "Season: autumn", "Season: winter"]);
    expect(seasons.every((s) => s.onlyMode === "sakura")).toBe(true);
  });
});
