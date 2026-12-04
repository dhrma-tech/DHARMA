// Cache tags shared by the data layer and /api/revalidate. No `server-only` here so
// tests and the revalidate route can import it anywhere.

/** Seconds that public reads (ONE API, Now section, settings) stay in Next's data cache. */
export const PUBLIC_REVALIDATE = 300;

/** Tag on every public DB read (Now items, site settings). */
export const PUBLIC_CACHE_TAG = "portfolio-public";

/** Tags ONE (or a person with the secret) may purge through POST /api/revalidate. */
export const REVALIDATE_TAGS = ["projects", "profile", "stats", "now", PUBLIC_CACHE_TAG] as const;
export type RevalidateTag = (typeof REVALIDATE_TAGS)[number];

export function isRevalidateTag(tag: unknown): tag is RevalidateTag {
  return typeof tag === "string" && (REVALIDATE_TAGS as readonly string[]).includes(tag);
}
