import { getPosts, getProjects } from "@/lib/data";
import { sql, withDb } from "@/lib/db";
import { getClientIp, hashIp, isSameOrigin, jsonError } from "@/lib/http";
import { RULES, rateLimit } from "@/lib/ratelimit";
import { slugSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROUTE = "api/views";
const NO_STORE = { "Cache-Control": "no-store" };

type Ctx = { params: Promise<{ slug: string }> };

/** Only real projects/posts get counters, so the table can't be spammed with junk slugs. */
async function isKnownSlug(slug: string) {
  return (await getProjects()).some((p) => p.slug === slug) || getPosts().some((p) => p.slug === slug);
}

async function validate(slug: string): Promise<Response | null> {
  if (!slugSchema.safeParse(slug).success || !(await isKnownSlug(slug))) {
    return jsonError(404, "NOT_FOUND", "Unknown slug.");
  }
  return null;
}

/** Live count (not cached: a counter that lags its own increments reads as broken). Null = unavailable. */
function readViews(slug: string): Promise<number | null> {
  return withDb(ROUTE, null, async (db) => {
    const [row] = await db<{ views: string }[]>`select views from portfolio.page_views where slug = ${slug}`;
    return row ? Number(row.views) : 0;
  });
}

function incrementView(slug: string): Promise<number | null> {
  return withDb(ROUTE, null, async (db) => {
    const [row] = await db<{ views: string }[]>`select portfolio.increment_view(${slug}) as views`;
    return Number(row.views);
  });
}

function unavailable() {
  return jsonError(503, "UNAVAILABLE", "View counts are unavailable.");
}

export async function GET(_req: Request, props: Ctx) {
  const params = await props.params;
  const invalid = await validate(params.slug);
  if (invalid) return invalid;
  const views = await readViews(params.slug);
  if (views === null) return unavailable();
  return Response.json({ views }, { headers: NO_STORE });
}

export async function POST(req: Request, props: Ctx) {
  const params = await props.params;
  if (!isSameOrigin(req)) return jsonError(403, "FORBIDDEN", "Cross-origin requests are not allowed.");
  const invalid = await validate(params.slug);
  if (invalid) return invalid;
  if (!sql) return unavailable();

  // One increment per slug per visitor per hour; repeats just read the count.
  const limit = await rateLimit(RULES.view, `${hashIp(getClientIp(req))}:${params.slug}`);
  const views = limit.success ? await incrementView(params.slug) : await readViews(params.slug);
  if (views === null) return unavailable();
  return Response.json({ views }, { headers: NO_STORE });
}
