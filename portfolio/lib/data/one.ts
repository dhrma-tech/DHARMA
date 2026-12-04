// Profile and projects from ONE's public API, with data/snapshot.json (written at build
// time by scripts/snapshot.mjs) as the fallback when ONE is down or returns an unknown
// version. No `server-only` and no fs, so this works in scripts and the Edge runtime.
import { z } from "zod";
import snapshotJson from "@/data/snapshot.json";
import { PUBLIC_REVALIDATE } from "@/lib/cache";
import { logError } from "@/lib/log";

const nullish = <T extends z.ZodType>(t: T) => t.nullable().optional();
/** "YYYY-MM-DD" (ONE stores the first of the month). */
const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}/);

export const OneProfileSchema = z.object({
  name: z.string().min(1),
  handle: nullish(z.string()),
  legal_name: nullish(z.string()),
  role: nullish(z.string()),
  headline: nullish(z.string()),
  positioning: nullish(z.string()),
  location: nullish(z.string()),
  availability: nullish(z.string()),
  public_email: nullish(z.string()),
  socials: nullish(z.record(z.string(), z.string())),
  site_url: nullish(z.string()),
  now_building: nullish(z.array(z.object({ slug: z.string().min(1), name: z.string().min(1), note: nullish(z.string()) }))),
  skills: nullish(z.array(z.object({ label: z.string().min(1), items: z.array(z.string()) }))),
});

export const OneExperienceSchema = z.object({
  org: z.string().min(1),
  title: z.string().min(1),
  start_date: IsoDate,
  end_date: nullish(IsoDate),
  bullets: nullish(z.array(z.string())),
});

export const OneEducationSchema = z.object({
  school: z.string().min(1),
  degree: z.string().min(1),
  start_date: nullish(IsoDate),
  end_date: nullish(IsoDate),
  detail: nullish(z.string()),
});

export const OneCertificationSchema = z.object({
  name: z.string().min(1),
  issuer: z.string().min(1),
  issued_on: nullish(IsoDate),
  credential_id: nullish(z.string()),
  url: nullish(z.string()),
});

export const OneProfileResponseSchema = z.object({
  v: z.literal(1),
  updated_at: nullish(z.string()),
  /** Null when Dharma switches the public profile off in ONE. */
  profile: OneProfileSchema.nullable(),
  experience: z.array(OneExperienceSchema).default([]),
  education: z.array(OneEducationSchema).default([]),
  certifications: z.array(OneCertificationSchema).default([]),
});

export const OneProjectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  one_liner: nullish(z.string()),
  description: nullish(z.string()),
  stack: nullish(z.array(z.string())),
  category: nullish(z.string()),
  public_status: nullish(z.string()),
  live_url: nullish(z.string()),
  screenshot_url: nullish(z.string()),
  featured: nullish(z.boolean()),
  featured_order: nullish(z.number()),
  dates: nullish(z.string()),
  facts: nullish(z.array(z.string())),
  progress: nullish(z.number()),
  repo: nullish(z.string()),
  stats: nullish(
    z.object({ stars: nullish(z.number()), last_push: nullish(z.string()), commits_30d: nullish(z.number()) })
  ),
});

export const OneProjectsResponseSchema = z.object({
  v: z.literal(1),
  updated_at: nullish(z.string()),
  projects: z.array(OneProjectSchema),
});

export type OneProfileResponse = z.infer<typeof OneProfileResponseSchema>;
export type OneProfile = z.infer<typeof OneProfileSchema>;
export type OneProject = z.infer<typeof OneProjectSchema>;
export type OneProjectsResponse = z.infer<typeof OneProjectsResponseSchema>;

/** Shape of data/snapshot.json: the raw API bodies, or null when a build never reached ONE. */
export const SnapshotSchema = z.object({
  profile: OneProfileResponseSchema.nullable(),
  projects: OneProjectsResponseSchema.nullable(),
});
export type Snapshot = z.infer<typeof SnapshotSchema>;

const ONE_TIMEOUT_MS = 6000;

export function oneApiUrl(): string | null {
  return process.env.ONE_API_URL?.trim().replace(/\/+$/, "") || null;
}

/** GET a ONE public route. Null on missing config, network error, non-2xx or a body that fails the schema (incl. v !== 1). */
async function fetchOne<T>(path: string, tag: string, schema: z.ZodType<T>): Promise<T | null> {
  const base = oneApiUrl();
  if (!base) return null;
  try {
    const res = await fetch(`${base}${path}`, {
      signal: AbortSignal.timeout(ONE_TIMEOUT_MS),
      next: { revalidate: PUBLIC_REVALIDATE, tags: [tag] },
    });
    if (!res.ok) {
      logError("lib/data/one", "HTTP", `${path} ${res.status}`);
      return null;
    }
    const parsed = schema.safeParse(await res.json());
    if (!parsed.success) {
      logError("lib/data/one", "BAD_PAYLOAD", `${path}: ${parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
      return null;
    }
    return parsed.data;
  } catch (err) {
    logError("lib/data/one", "FETCH", err);
    return null;
  }
}

/** data/snapshot.json, validated. An invalid file counts as empty. */
export function readSnapshot(raw: unknown = snapshotJson): Snapshot {
  const parsed = SnapshotSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  logError("lib/data/one", "BAD_SNAPSHOT", parsed.error.issues[0]?.message);
  return { profile: null, projects: null };
}

/** Live profile response, else the build-time snapshot, else null (callers use data/*.ts). */
export async function getOneProfileResponse(): Promise<OneProfileResponse | null> {
  return (await fetchOne("/api/public/profile", "profile", OneProfileResponseSchema)) ?? readSnapshot().profile;
}

/** Live projects response, else the build-time snapshot, else null (callers use content/projects). */
export async function getOneProjectsResponse(): Promise<OneProjectsResponse | null> {
  return (await fetchOne("/api/public/projects", "projects", OneProjectsResponseSchema)) ?? readSnapshot().projects;
}

// ---------- mapping helpers ----------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-05-01" → "May 2026". */
export function formatMonth(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "May 2026 – Present", "Nov 2025 – May 2026", or one month when start = end. */
export function formatRange(start: string | null | undefined, end: string | null | undefined): string {
  if (!start) return end ? formatMonth(end) : "Present";
  const from = formatMonth(start);
  if (!end) return `${from} – Present`;
  const to = formatMonth(end);
  return from === to ? from : `${from} – ${to}`;
}
