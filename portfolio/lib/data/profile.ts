// Profile, experience, education, certifications and stack.
// Source order: ONE's public API → data/snapshot.json (build time) → data/*.ts.
// No fs and no `server-only`, so this is safe in the Edge runtime (OG images) and in
// plain Node scripts.
import { z } from "zod";
import { site } from "@/data/site";
import { experience } from "@/data/experience";
import { education } from "@/data/education";
import { certifications } from "@/data/certifications";
import { stack } from "@/data/stack";
import { now as fallbackNow } from "@/data/now";
import { logError } from "@/lib/log";
import {
  formatMonth,
  formatRange,
  getOneProfileResponse,
  readSnapshot,
  type OneProfile,
  type OneProfileResponse,
} from "./one";
import {
  CertificationSchema,
  EducationSchema,
  ExperienceSchema,
  NowSchema,
  ProfileSchema,
  SiteSchema,
  StackGroupSchema,
  type Certification,
  type Education,
  type Experience,
  type Now,
  type Profile,
  type StackGroup,
} from "./schemas";

export function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown, where: string): T {
  const res = schema.safeParse(value);
  if (!res.success) {
    const issues = res.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    throw new Error(`Invalid content in ${where}: ${issues}`);
  }
  return res.data;
}

const isHttpUrl = (v: string | null | undefined): v is string => {
  if (!v) return false;
  try {
    return /^https?:$/.test(new URL(v).protocol);
  } catch {
    return false;
  }
};

// ---------- local data (last-resort fallback, and fields ONE doesn't hold) ----------

/** One display name everywhere; the legal name only goes into JSON-LD. */
export function getLocalProfile(): Profile {
  const s = parseOrThrow(SiteSchema, site, "data/site.ts");
  const { name, shortName, ...rest } = s;
  return parseOrThrow(ProfileSchema, { ...rest, name: shortName, legalName: name }, "data/site.ts");
}

export function getLocalExperience(): Experience[] {
  return parseOrThrow(z.array(ExperienceSchema), experience, "data/experience.ts");
}

export function getLocalEducation(): Education[] {
  return parseOrThrow(z.array(EducationSchema), education, "data/education.ts");
}

export function getLocalCertifications(): Certification[] {
  return parseOrThrow(z.array(CertificationSchema), certifications, "data/certifications.ts");
}

export function getLocalStack(): StackGroup[] {
  return parseOrThrow(z.array(StackGroupSchema), stack, "data/stack.ts");
}

/** Static fallback for Now (live copy comes from the database via getNow()). */
export function getStaticNow(): Now {
  return parseOrThrow(NowSchema, fallbackNow, "data/now.ts");
}

// ---------- ONE → site shapes (pure, tested) ----------

/**
 * ONE's public fields over the local profile. Fields ONE doesn't hold (bio, about,
 * college, resume, …) stay local. A preview's NEXT_PUBLIC_SITE_URL wins over ONE's site_url.
 * If the result fails the schema, the local profile is served.
 */
export function mergeProfile(local: Profile, one: OneProfile | null | undefined): Profile {
  if (!one) return local;
  const socials = { ...local.socials };
  for (const key of ["github", "linkedin", "x"] as const) {
    const v = one.socials?.[key];
    if (isHttpUrl(v)) socials[key] = v;
  }
  const merged = {
    ...local,
    name: one.name || local.name,
    legalName: one.legal_name || local.legalName,
    role: one.role || local.role,
    tagline: one.headline ? one.headline.replace(/\.\s*$/, "") : local.tagline,
    positioning: one.positioning || local.positioning,
    location: one.location || local.location,
    availability: one.availability || local.availability,
    email: one.public_email || local.email,
    socials,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || (isHttpUrl(one.site_url) ? one.site_url.replace(/\/+$/, "") : local.siteUrl),
    nowBuilding: one.now_building?.length
      ? one.now_building.map((b) => ({ name: b.name, slug: b.slug, note: b.note ?? "" }))
      : local.nowBuilding,
  };
  const res = ProfileSchema.safeParse(merged);
  if (!res.success) {
    logError("lib/data/profile", "BAD_ONE_PROFILE", res.error.issues[0]?.message);
    return local;
  }
  return res.data;
}

/** Flat ONE rows → one entry per organisation (first-seen order), each role with its date range. */
export function mapExperience(rows: OneProfileResponse["experience"]): Experience[] {
  const byOrg = new Map<string, Experience>();
  for (const r of rows) {
    const bullets = (r.bullets ?? []).filter(Boolean);
    const role = {
      title: r.title,
      dates: formatRange(r.start_date, r.end_date),
      description: bullets[0] ?? "",
      ...(bullets.length > 1 ? { highlights: bullets.slice(1) } : {}),
    };
    const entry = byOrg.get(r.org);
    if (entry) entry.roles.push(role);
    else byOrg.set(r.org, { org: r.org, roles: [role] });
  }
  return [...byOrg.values()];
}

export function mapEducation(rows: OneProfileResponse["education"]): Education[] {
  return rows.map((e) => ({
    school: e.school,
    degree: e.degree,
    dates: formatRange(e.start_date, e.end_date),
    ...(e.detail ? { detail: e.detail } : {}),
  }));
}

/** Issuer logos are site assets, so they come from data/certifications.ts by name. */
export function mapCertifications(rows: OneProfileResponse["certifications"], local: Certification[]): Certification[] {
  const logos = new Map(local.filter((c) => c.logo).map((c) => [c.name.toLowerCase(), c.logo!]));
  return rows.map((c) => {
    const logo = logos.get(c.name.toLowerCase());
    return {
      name: c.name,
      issuer: c.issuer,
      date: c.issued_on ? formatMonth(c.issued_on) : "",
      ...(isHttpUrl(c.url) ? { url: c.url } : {}),
      ...(c.credential_id ? { credentialId: c.credential_id } : {}),
      ...(logo ? { logo } : {}),
    };
  });
}

// ---------- public reads ----------

export async function getProfile(): Promise<Profile> {
  return mergeProfile(getLocalProfile(), (await getOneProfileResponse())?.profile);
}

/** Sync, snapshot-backed profile for module-scope and Edge code (OG images, robots). */
export function getSnapshotProfile(): Profile {
  return mergeProfile(getLocalProfile(), readSnapshot().profile?.profile);
}

export async function getExperience(): Promise<Experience[]> {
  const rows = (await getOneProfileResponse())?.experience;
  return rows?.length ? mapExperience(rows) : getLocalExperience();
}

export async function getEducation(): Promise<Education[]> {
  const rows = (await getOneProfileResponse())?.education;
  return rows?.length ? mapEducation(rows) : getLocalEducation();
}

export async function getCertifications(): Promise<Certification[]> {
  const rows = (await getOneProfileResponse())?.certifications;
  return rows?.length ? mapCertifications(rows, getLocalCertifications()) : getLocalCertifications();
}

export async function getStack(): Promise<StackGroup[]> {
  const skills = (await getOneProfileResponse())?.profile?.skills?.filter((g) => g.items.length > 0);
  return skills?.length ? skills : getLocalStack();
}
