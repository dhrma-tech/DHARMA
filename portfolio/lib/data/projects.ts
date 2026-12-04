// Projects: ONE's public list (which projects, their facts, order and status) merged by
// slug with content/projects/<slug>.mdx (long case study, cover image and alt text).
// No `server-only`: scripts/index-content.ts uses this from plain Node.
import { cache } from "react";
import { logError } from "@/lib/log";
import { getOneProfileResponse, getOneProjectsResponse, type OneProject } from "./one";
import { getLocalProfile } from "./profile";
import { getLocalProjects, projectLinks } from "./static";
import {
  ProjectCategorySchema,
  ProjectSchema,
  ProjectStatusSchema,
  type Project,
  type ProjectCategory,
} from "./schemas";

export interface ProjectEntry {
  project: Project;
  /** MDX case study; empty for a project that only exists in ONE. */
  body: string;
}

const httpUrl = (v: string | null | undefined): string | undefined => {
  if (!v) return undefined;
  try {
    return /^https?:$/.test(new URL(v).protocol) ? v : undefined;
  } catch {
    return undefined;
  }
};

/** First four-digit year in "May 2026 – Present". */
const yearOf = (dates: string | null | undefined) => {
  const m = dates?.match(/\b(19|20)\d{2}\b/);
  return m ? Number(m[0]) : undefined;
};

/**
 * ONE's screenshot URLs point at this site's own /projects/<slug>/… files. Those become
 * local paths (next/image, CSP img-src 'self'); any other host is ignored and the
 * drawn title card is used.
 */
export function localCover(url: string | null | undefined, siteHosts: string[]): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("/projects/")) return url;
  try {
    const u = new URL(url);
    return siteHosts.includes(u.host) && u.pathname.startsWith("/projects/") ? u.pathname : undefined;
  } catch {
    return undefined;
  }
}

/**
 * One ONE project over its MDX (if any). ONE's value wins when present; the MDX fills
 * the gaps and always supplies cover alt text, licence and the private-repo flag.
 * Returns null (logged) when the result fails the schema, so one bad row can't break a page.
 */
export function mergeProject(one: OneProject, local: ProjectEntry | undefined, siteHosts: string[]): ProjectEntry | null {
  const fm = local?.project;
  const summary = one.one_liner || fm?.summary || one.name;
  const repo = httpUrl(one.repo) ?? fm?.repo;
  const live = httpUrl(one.live_url) ?? fm?.live;
  const cover = fm?.cover ?? localCover(one.screenshot_url, siteHosts);
  const status = ProjectStatusSchema.safeParse(one.public_status);
  const category = ProjectCategorySchema.safeParse(one.category);
  const year = fm?.year ?? yearOf(one.dates) ?? new Date().getFullYear();
  const project = {
    slug: one.slug,
    title: one.name,
    summary,
    description: one.description || fm?.description || summary,
    year,
    dates: one.dates || fm?.dates || String(year),
    status: status.success ? status.data : (fm?.status ?? "In progress"),
    stack: one.stack?.length ? one.stack : (fm?.stack ?? []),
    category: category.success ? category.data : (fm?.category ?? "Other"),
    featured: one.featured ?? fm?.featured ?? false,
    order: one.featured_order ?? fm?.order ?? Number.MAX_SAFE_INTEGER,
    ...(repo ? { repo } : {}),
    ...(live ? { live } : {}),
    ...(cover ? { cover } : {}),
    ...(fm?.coverAlt ? { coverAlt: fm.coverAlt } : {}),
    ...(fm?.private ? { private: true } : {}),
    ...(one.facts?.length ? { facts: one.facts } : fm?.facts ? { facts: fm.facts } : {}),
    ...(fm?.licence ? { licence: fm.licence } : {}),
    ...(typeof one.progress === "number" ? { progress: one.progress } : {}),
    ...(one.stats
      ? { stats: { stars: one.stats.stars ?? null, lastPush: one.stats.last_push ?? null, commits30d: one.stats.commits_30d ?? null } }
      : {}),
    links: projectLinks({ repo, live }),
  };
  const res = ProjectSchema.safeParse(project);
  if (!res.success) {
    logError("lib/data/projects", "BAD_ONE_PROJECT", `${one.slug}: ${res.error.issues[0]?.message}`);
    return local ?? null;
  }
  return { project: res.data, body: local?.body ?? "" };
}

/**
 * ONE decides which projects are public and their order. MDX files ONE doesn't list are
 * left out; with no ONE data at all (no API, no snapshot) the MDX list is served as is.
 */
export function mergeProjects(one: OneProject[] | null | undefined, local: ProjectEntry[], siteHosts: string[]): ProjectEntry[] {
  if (!one) return local;
  const bySlug = new Map(local.map((e) => [e.project.slug, e]));
  return one
    .map((p) => mergeProject(p, bySlug.get(p.slug), siteHosts))
    .filter((e): e is ProjectEntry => e !== null)
    .sort((a, b) => a.project.order - b.project.order);
}

function hostOf(url: string | null | undefined): string | null {
  try {
    return url ? new URL(url).host : null;
  } catch {
    return null;
  }
}

const loadProjects = cache(async (): Promise<ProjectEntry[]> => {
  const [projects, profile] = await Promise.all([getOneProjectsResponse(), getOneProfileResponse()]);
  const siteHosts = [hostOf(getLocalProfile().siteUrl), hostOf(profile?.profile?.site_url)].filter((h): h is string => !!h);
  return mergeProjects(projects?.projects, getLocalProjects(), siteHosts);
});

/** All public projects sorted by `order`, optionally filtered. */
export async function getProjects(opts: { featured?: boolean; category?: ProjectCategory } = {}): Promise<Project[]> {
  return (await loadProjects())
    .map((e) => e.project)
    .filter((p) => opts.featured === undefined || p.featured === opts.featured)
    .filter((p) => !opts.category || p.category === opts.category);
}

/** A single project with its MDX body (empty when ONE-only), or null if it isn't public. */
export async function getProject(slug: string): Promise<ProjectEntry | null> {
  return (await loadProjects()).find((e) => e.project.slug === slug) ?? null;
}
