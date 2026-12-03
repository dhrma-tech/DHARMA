import "server-only";
import { cache } from "react";
import { logError } from "@/lib/log";
import { parseOneStats } from "@/lib/oneStats";
import { getSupabasePublic } from "@/lib/supabase/client";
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
      next: { revalidate: ONE_REVALIDATE },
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

/**
 * Ask needs Gemini plus the Supabase knowledge base. Probes the table once per
 * revalidation; if the DB is paused or unreachable, Ask renders nothing.
 */
export const isAskAvailable = cache(async (): Promise<boolean> => {
  if (!process.env.GEMINI_API_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  const db = getSupabasePublic();
  if (!db) return false;
  try {
    // site_settings is anon-readable, so this only answers "is the DB up?".
    const { error } = await db
      .from("site_settings")
      .select("key", { head: true, count: "exact" })
      .abortSignal(AbortSignal.timeout(3000));
    return !error;
  } catch (err) {
    logError("lib/data/live", "ASK_PROBE", err);
    return false;
  }
});
