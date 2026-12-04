// Build-time snapshot of ONE's public profile and projects → data/snapshot.json.
// Runs before `next build` (npm "prebuild"). The site serves this file whenever a runtime
// fetch to ONE fails or returns an unknown version. Never fails the build: an endpoint
// that can't be fetched keeps its previous snapshot.
import fs from "node:fs";
import path from "node:path";
import { config } from "dotenv";
import type { z } from "zod";
import {
  OneProfileResponseSchema,
  OneProjectsResponseSchema,
  SnapshotSchema,
  oneApiUrl,
  type Snapshot,
} from "@/lib/data/one";

config({ path: ".env.local", quiet: true });

const FILE = path.join(process.cwd(), "data", "snapshot.json");

function readExisting(): Snapshot {
  try {
    const parsed = SnapshotSchema.safeParse(JSON.parse(fs.readFileSync(FILE, "utf8")));
    if (parsed.success) return parsed.data;
  } catch {
    // Missing or unreadable: start empty.
  }
  return { profile: null, projects: null };
}

async function fetchJson<T>(base: string, route: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const res = await fetch(`${base}${route}`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) {
      console.warn(`[snapshot] ${route}: HTTP ${res.status}, keeping the previous snapshot`);
      return null;
    }
    const parsed = schema.safeParse(await res.json());
    if (!parsed.success) {
      console.warn(`[snapshot] ${route}: unexpected payload (${parsed.error.issues[0]?.message}), keeping the previous snapshot`);
      return null;
    }
    return parsed.data;
  } catch (err) {
    console.warn(`[snapshot] ${route}: ${err instanceof Error ? err.message : err}, keeping the previous snapshot`);
    return null;
  }
}

async function main() {
  const base = oneApiUrl();
  if (!base) {
    console.warn("[snapshot] ONE_API_URL is not set, keeping the previous snapshot");
    return;
  }
  const previous = readExisting();
  const [profile, projects] = await Promise.all([
    fetchJson(base, "/api/public/profile", OneProfileResponseSchema),
    fetchJson(base, "/api/public/projects", OneProjectsResponseSchema),
  ]);
  const next: Snapshot = { profile: profile ?? previous.profile, projects: projects ?? previous.projects };
  const text = `${JSON.stringify(next, null, 2)}\n`;
  if (fs.existsSync(FILE) && fs.readFileSync(FILE, "utf8") === text) {
    console.log("[snapshot] unchanged");
    return;
  }
  fs.writeFileSync(FILE, text);
  console.log(`[snapshot] wrote data/snapshot.json (${next.projects?.projects.length ?? 0} projects, profile ${next.profile?.profile ? "on" : "off"})`);
}

main().catch((err) => {
  console.warn(`[snapshot] skipped: ${err instanceof Error ? err.message : err}`);
});
