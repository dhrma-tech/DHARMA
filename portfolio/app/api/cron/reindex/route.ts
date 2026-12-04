import { getGenAI } from "@/lib/ai/gemini";
import { reindex } from "@/lib/ai/reindex";
import { sql } from "@/lib/db";
import { jsonError, secretsMatch } from "@/lib/http";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Weekly Vercel Cron (see vercel.json). Vercel sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (!secretsMatch(auth?.replace(/^Bearer /, ""), process.env.CRON_SECRET)) {
    return jsonError(401, "UNAUTHORIZED", "Missing or invalid cron secret.");
  }
  const ai = getGenAI();
  if (!ai || !sql) return jsonError(503, "UNAVAILABLE", "Gemini or the database is not configured.");
  try {
    const result = await reindex(ai, sql);
    return Response.json({ ok: true, ...result });
  } catch (err) {
    logError("api/cron/reindex", "REINDEX", err);
    return jsonError(500, "INTERNAL", "Re-index failed; the previous index is unchanged.");
  }
}
