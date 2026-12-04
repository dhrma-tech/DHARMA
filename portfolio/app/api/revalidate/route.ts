import { revalidatePath, revalidateTag } from "next/cache";
import { REVALIDATE_TAGS, isRevalidateTag, type RevalidateTag } from "@/lib/cache";
import { jsonError, secretsMatch } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 1024;

/**
 * Purges cached reads and re-renders the site. Header: `x-revalidate-secret`.
 * Optional JSON body `{"tags": ["projects", "profile", "stats"]}` (ONE sends this after a
 * sync); only REVALIDATE_TAGS are honoured, anything else is ignored and reported. No body
 * (or no tags) purges every allowed tag.
 */
export async function POST(req: Request) {
  if (!secretsMatch(req.headers.get("x-revalidate-secret"), process.env.REVALIDATE_SECRET)) {
    return jsonError(401, "UNAUTHORIZED", "Missing or invalid revalidate secret.");
  }

  const text = await req.text();
  if (text.length > MAX_BODY) return jsonError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");

  let requested: unknown[] | null = null;
  if (text.trim()) {
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return jsonError(400, "BAD_REQUEST", "Body must be valid JSON.");
    }
    const tags = (body as { tags?: unknown } | null)?.tags;
    if (tags !== undefined && !Array.isArray(tags)) return jsonError(400, "VALIDATION", "tags must be an array of strings.");
    requested = tags ?? null;
  }

  const tags: RevalidateTag[] = requested?.length ? [...new Set(requested.filter(isRevalidateTag))] : [...REVALIDATE_TAGS];
  const ignored = requested?.filter((t) => !isRevalidateTag(t)).map(String) ?? [];
  if (tags.length === 0) return jsonError(400, "VALIDATION", `No allowed tags. Allowed: ${REVALIDATE_TAGS.join(", ")}.`);

  // Next 16: a cache-life profile is required; "max" = stale-while-revalidate.
  for (const tag of tags) revalidateTag(tag, "max");
  // Every page renders profile data (header, footer), so the whole tree goes.
  revalidatePath("/", "layout");
  return Response.json({ ok: true, tags, ignored, revalidated: ["/"], at: new Date().toISOString() });
}
