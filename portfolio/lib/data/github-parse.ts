// Pure parsers/filters for GitHub data (no fetch, no server-only) so they can be unit-tested.
import type { ContributionCalendar, ContributionDay } from "./schemas";

/** Conventional-commit types and words that show activity but prove nothing. */
const NOISE_TYPE = /^(chore|style|format|ci|build|docs|test|tests|wip)(\(.+?\))?!?:/i;
const NOISE_WORD = /\b(prettier|format(ting|ted)?|lint(ing)?|typo|bump|merge)\b/i;

/** True for commits worth showing under "recently shipped". */
export function isShippable(message: string): boolean {
  const m = message.trim();
  if (!m) return false;
  if (/^Merge (branch|pull request|remote-tracking)/.test(m)) return false;
  if (NOISE_TYPE.test(m)) return false;
  if (NOISE_WORD.test(m)) return false;
  return true;
}

const LEVELS: Record<string, number> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

interface GraphQLCalendar {
  totalContributions: number;
  weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }[];
}

export function fromGraphQL(cal: GraphQLCalendar): ContributionCalendar {
  return {
    total: cal.totalContributions,
    weeks: cal.weeks.map((w) =>
      w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0 }))
    ),
  };
}

/**
 * Parses the public calendar fragment at github.com/users/<user>/contributions.
 * Cells: <td data-date data-level id>, counts in <tool-tip for=id>"N contributions on …"</tool-tip>.
 * Returns null if the markup is not recognised.
 */
export function fromContributionsHtml(html: string): ContributionCalendar | null {
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = /^(\d[\d,]*) contributions?/.exec(m[2].trim());
    counts.set(m[1], n ? Number(n[1].replace(/,/g, "")) : 0);
  }
  const days: ContributionDay[] = [];
  for (const m of html.matchAll(/<td\b[^>]*class="ContributionCalendar-day"[^>]*>/g)) {
    const tag = m[0];
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(tag)?.[1];
    const level = /data-level="([0-4])"/.exec(tag)?.[1];
    const id = /\bid="([^"]+)"/.exec(tag)?.[1];
    if (!date || level === undefined) continue;
    days.push({ date, level: Number(level), count: (id && counts.get(id)) || 0 });
  }
  if (days.length < 7) return null;
  // The table is laid out row by row (weekday); regroup into week columns by date.
  days.sort((a, b) => a.date.localeCompare(b.date));
  const weeks: ContributionDay[][] = [];
  for (const d of days) {
    const dow = new Date(`${d.date}T00:00:00Z`).getUTCDay();
    if (weeks.length === 0 || dow === 0) weeks.push([]);
    weeks[weeks.length - 1].push(d);
  }
  const totalMatch = /([\d,]+)\s+contributions?\s+in the last year/.exec(html.replace(/\s+/g, " "));
  const total = totalMatch ? Number(totalMatch[1].replace(/,/g, "")) : days.reduce((s, d) => s + d.count, 0);
  return { total, weeks };
}
