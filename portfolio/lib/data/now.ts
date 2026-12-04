import "server-only";
import { unstable_cache } from "next/cache";
import { PUBLIC_CACHE_TAG, PUBLIC_REVALIDATE } from "@/lib/cache";
import { sql } from "@/lib/db";
import { logError } from "@/lib/log";
import { getLocalProfile, getProfile, getStaticNow } from "./profile";
import type { NowData } from "./schemas";

/**
 * `site_settings.open_to_work`: "false"/"no"/"" hides the badge, "true"/"yes" shows the
 * profile's label (ONE, else data/site), anything else is used as the label itself.
 */
export function parseAvailability(value: string | undefined, fallback = getLocalProfile().availability): string | null {
  if (value === undefined) return fallback;
  const v = value.trim();
  if (/^(false|no|0|off)?$/i.test(v)) return null;
  if (/^(true|yes|1|on)$/i.test(v)) return fallback;
  return v;
}

interface NowRows {
  items: { text: string; updated: string }[];
  settings: { key: string; value: string; updated: string }[];
}

/** portfolio.now_items + site_settings, cached 5 min and purged by the now/profile tags. */
const readNowRows = unstable_cache(
  async (): Promise<NowRows> => {
    if (!sql) throw new Error("database not configured");
    const [items, settings] = await Promise.all([
      sql<{ text: string; updated_at: Date }[]>`
        select text, updated_at from portfolio.now_items where active order by position`,
      sql<{ key: string; value: string; updated_at: Date }[]>`
        select key, value, updated_at from portfolio.site_settings`,
    ]);
    // unstable_cache stores JSON, so dates travel as ISO strings.
    return {
      items: items.map((r) => ({ text: r.text, updated: new Date(r.updated_at).toISOString() })),
      settings: settings.map((r) => ({ key: r.key, value: r.value, updated: new Date(r.updated_at).toISOString() })),
    };
  },
  ["portfolio-now"],
  { tags: [PUBLIC_CACHE_TAG, "now", "profile"], revalidate: PUBLIC_REVALIDATE }
);

/** Now items + hero status from the database (cached 5 min), falling back to data/now.ts. */
export async function getNow(): Promise<NowData> {
  const fallbackNow = getStaticNow();
  const defaultAvailability = (await getProfile()).availability;
  // Fallback copy never carries a date: an old date would read as "stale".
  const fallback: NowData = { items: fallbackNow.items, updated: null, availability: defaultAvailability };
  if (!sql) return fallback;
  try {
    const { items, settings } = await readNowRows();
    if (items.length === 0) return fallback;
    const map = new Map(settings.map((s) => [s.key, s.value]));
    const updated = [...items, ...settings]
      .map((row) => row.updated)
      .sort()
      .at(-1)!
      .slice(0, 10);
    return {
      items: items.map((row) => row.text),
      updated,
      availability: parseAvailability(map.get("open_to_work"), defaultAvailability),
    };
  } catch (err) {
    logError("lib/data/now", "FETCH", err);
    return fallback;
  }
}
