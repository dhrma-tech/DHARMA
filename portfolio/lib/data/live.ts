import "server-only";
import { cache } from "react";
import { logError } from "@/lib/log";
import { parseOneStats } from "@/lib/oneStats";
import { sql } from "@/lib/db";
import { getContributions, getGitHubActivity } from "./github";
import type { OneStats, Stats } from "./schemas";

const ONE_REVALIDATE = 300;

/** "Live from ONE": stats Dharma switched on in ONE. Null when ONE is unset, down or empty. */
export async function getOneStats(): Promise<OneStats | null> {
  const base = process.env.NEXT_PUBLIC_ONE_URL?.replace(/\/$/, "");
  if (!base) return null;
  try {
    const res = await fetch(`${base}/api/public-stats`, {
      signal: AbortSignal.timeout(6000),
      next: { revalidate: ONE_REVALIDATE, tags: ["stats"] },
    });
    if (!res.ok) return null;
    return parseOneStats(await res.json());
  } catch (err) {
    logError("lib/data/live", "ONE_STATS", err);
    return null;
  }
}

/** Everything "live" on the site in one call; each part fails on its own to null / []. */
export const getStats = cache(async (): Promise<Stats> => {
  const [contributions, activity, one] = await Promise.all([getContributions(), getGitHubActivity(), getOneStats()]);
  return { contributions, shipped: activity?.commits ?? [], one };
});

const ASK_PROBE_MS = 3000;

/**
 * Ask needs Gemini plus the knowledge base. Probes the database once per render (pages
 * revalidate every 5 minutes); if it is unset or unreachable, Ask renders nothing.
 */
export const isAskAvailable = cache(async (): Promise<boolean> => {
  if (!process.env.GEMINI_API_KEY || !sql) return false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const probe = sql`select 1 from portfolio.knowledge_chunks limit 1`.then((rows) => rows.length > 0);
    const timeout = new Promise<boolean>((resolve) => {
      timer = setTimeout(() => resolve(false), ASK_PROBE_MS);
    });
    // An empty index answers nothing useful, so it counts as "off" too.
    return await Promise.race([probe, timeout]);
  } catch (err) {
    logError("lib/data/live", "ASK_PROBE", err);
    return false;
  } finally {
    clearTimeout(timer);
  }
});
