import "server-only";
import { logError } from "@/lib/log";
import { getSupabasePublic } from "@/lib/supabase/client";
import { getProfile, getStaticNow } from "./profile";
import type { NowData } from "./schemas";

/**
 * `site_settings.open_to_work`: "false"/"no"/"" hides the badge, "true"/"yes" shows the
 * default label from data/site, anything else is used as the label itself.
 */
export function parseAvailability(value: string | undefined): string | null {
  const fallback = getProfile().availability;
  if (value === undefined) return fallback;
  const v = value.trim();
  if (/^(false|no|0|off)?$/i.test(v)) return null;
  if (/^(true|yes|1|on)$/i.test(v)) return fallback;
  return v;
}

/** Now items + hero status from Supabase (cached 5 min), falling back to data/now.ts. */
export async function getNow(): Promise<NowData> {
  const fallbackNow = getStaticNow();
  // Fallback copy never carries a date: an old date would read as "stale".
  const fallback: NowData = { items: fallbackNow.items, updated: null, availability: getProfile().availability };
  const db = getSupabasePublic();
  if (!db) return fallback;
  try {
    const [items, settings] = await Promise.all([
      db.from("now_items").select("text, updated_at").eq("active", true).order("position"),
      db.from("site_settings").select("key, value, updated_at"),
    ]);
    if (items.error) throw new Error(items.error.message);
    if (settings.error) throw new Error(settings.error.message);
    if (items.data.length === 0) return fallback;

    const map = new Map(settings.data.map((s) => [s.key as string, s.value as string]));
    const updated = [...items.data, ...settings.data]
      .map((row) => row.updated_at as string)
      .sort()
      .at(-1)!
      .slice(0, 10);

    return {
      items: items.data.map((row) => row.text as string),
      updated,
      availability: parseAvailability(map.get("open_to_work")),
    };
  } catch (err) {
    logError("lib/data/now", "FETCH", err);
    return fallback;
  }
}
