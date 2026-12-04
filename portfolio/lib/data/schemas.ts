// Typed contracts for every content read. Profile and projects come from ONE's public
// API (lib/data/one.ts) merged over data/*.ts and content/*.mdx. Keep these shapes stable.
import { z } from "zod";

export const SocialsSchema = z.object({
  github: z.url(),
  linkedin: z.url(),
  x: z.url(),
});

/** Raw shape of data/site.ts. */
export const SiteSchema = z.object({
  name: z.string().min(1),
  shortName: z.string().min(1),
  role: z.string().min(1),
  tagline: z.string(),
  positioning: z.string(),
  bio: z.string(),
  about: z.string(),
  availability: z.string(),
  email: z.email(),
  socials: SocialsSchema,
  location: z.string(),
  college: z.string(),
  discipline: z.string(),
  focus: z.string(),
  yearsExperience: z.number(),
  resumeUrl: z.string(),
  siteUrl: z.url(),
  /** What I'm building now, in display order; slug links to /projects/<slug>. */
  nowBuilding: z.array(z.object({ name: z.string().min(1), slug: z.string().min(1), note: z.string() })).min(1),
});

/** What pages render. `name` is the one display name used everywhere; `legalName` only in JSON-LD. */
export const ProfileSchema = SiteSchema.omit({ name: true, shortName: true }).extend({
  name: z.string().min(1),
  legalName: z.string().min(1),
});

export const RoleSchema = z.object({
  title: z.string().min(1),
  dates: z.string().min(1),
  description: z.string(),
  /** Impact bullets (filled by the content refresh). */
  highlights: z.array(z.string()).optional(),
});

export const ExperienceSchema = z.object({ org: z.string().min(1), roles: z.array(RoleSchema).min(1) });

export const EducationSchema = z.object({
  school: z.string().min(1),
  degree: z.string().min(1),
  dates: z.string().min(1),
  detail: z.string().optional(),
});

export const CertificationSchema = z.object({
  name: z.string().min(1),
  issuer: z.string().min(1),
  /** "May 2026"; empty when ONE has no issue date. */
  date: z.string(),
  url: z.url().optional(),
  logo: z.string().optional(),
  credentialId: z.string().optional(),
});

export const StackGroupSchema = z.object({ label: z.string().min(1), items: z.array(z.string()).min(1) });

/** ONE's categories. The project filter offers AI and Web; the rest show under All. */
export const ProjectCategorySchema = z.enum(["AI", "Web", "Hardware", "Tool", "Other"]);
/** "AI & Workflows" for AI, the category name otherwise. */
export function categoryLabel(category: z.infer<typeof ProjectCategorySchema>): string {
  return category === "AI" ? "AI & Workflows" : category;
}

export const ProjectStatusSchema = z.enum(["In progress", "Shipped", "Archived"]);

/** Frontmatter of content/projects/*.mdx */
export const ProjectFrontmatterSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  description: z.string().min(1),
  year: z.number().int(),
  /** Original date range, e.g. "May 2026 – Present" */
  dates: z.string().min(1),
  status: ProjectStatusSchema,
  stack: z.array(z.string()).min(1),
  category: ProjectCategorySchema,
  featured: z.boolean(),
  /** Sort position in the list (ascending). */
  order: z.number(),
  repo: z.url().optional(),
  live: z.url().optional(),
  /** Image path under /public. Falls back to a generated title card. */
  cover: z.string().optional(),
  coverAlt: z.string().optional(),
  private: z.boolean().optional(),
  facts: z.array(z.string()).optional(),
  licence: z.string().optional(),
});

export const ProjectLinkSchema = z.object({
  kind: z.enum(["live", "repo"]),
  /** Visible, specific link text, e.g. "Live: copy-dogg.vercel.app". */
  label: z.string(),
  href: z.url(),
});

export const ProjectStatsSchema = z.object({
  stars: z.number().nullable(),
  lastPush: z.string().nullable(),
  commits30d: z.number().nullable(),
});

export const ProjectSchema = ProjectFrontmatterSchema.extend({
  slug: z.string().min(1),
  /** ONE may list a project before its stack is filled in. */
  stack: z.array(z.string()),
  links: z.array(ProjectLinkSchema),
  /** 0–100 from ONE's Build board. */
  progress: z.number().optional(),
  /** GitHub stats from ONE's sync; only for public repos. */
  stats: ProjectStatsSchema.optional(),
});

export const PostFrontmatterSchema = z.object({
  title: z.string().min(1),
  /** ISO date, e.g. "2026-10-14" */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  summary: z.string(),
});
export const PostSchema = PostFrontmatterSchema.extend({ slug: z.string().min(1) });

export const NowSchema = z.object({
  items: z.array(z.string()),
  /** ISO date, e.g. "2026-10-14" */
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export const NowDataSchema = NowSchema.extend({
  /** Live date from the database; null when the data is the static fallback, so no stale date is shown. */
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  /** Hero availability badge; null hides it. */
  availability: z.string().nullable(),
});

export const CommitSchema = z.object({
  repo: z.string(),
  message: z.string(),
  url: z.url(),
  /** ISO timestamp */
  date: z.string(),
});

export const ContributionDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  count: z.number().int().nonnegative(),
  level: z.number().int().min(0).max(4),
});
export const ContributionCalendarSchema = z.object({
  total: z.number().int().nonnegative(),
  /** Columns of 7 days (Sunday first), oldest week first. */
  weeks: z.array(z.array(ContributionDaySchema)),
});

export const OneStatsSchema = z.object({
  updatedAt: z.string().nullable(),
  chips: z.array(z.object({ key: z.string(), value: z.string(), label: z.string() })),
  focus: z.string().nullable(),
  grid: z.array(z.number().int().min(0).max(4)),
});

export const StatsSchema = z.object({
  contributions: ContributionCalendarSchema.nullable(),
  shipped: z.array(CommitSchema),
  one: OneStatsSchema.nullable(),
});

export type Socials = z.infer<typeof SocialsSchema>;
export type Site = z.infer<typeof SiteSchema>;
export type Profile = z.infer<typeof ProfileSchema>;
export type Role = z.infer<typeof RoleSchema>;
export type Experience = z.infer<typeof ExperienceSchema>;
export type Education = z.infer<typeof EducationSchema>;
export type Certification = z.infer<typeof CertificationSchema>;
export type StackGroup = z.infer<typeof StackGroupSchema>;
export type ProjectCategory = z.infer<typeof ProjectCategorySchema>;
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;
export type ProjectFrontmatter = z.infer<typeof ProjectFrontmatterSchema>;
export type ProjectLink = z.infer<typeof ProjectLinkSchema>;
export type ProjectStats = z.infer<typeof ProjectStatsSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type PostFrontmatter = z.infer<typeof PostFrontmatterSchema>;
export type Post = z.infer<typeof PostSchema>;
export type Now = z.infer<typeof NowSchema>;
export type NowData = z.infer<typeof NowDataSchema>;
export type Commit = z.infer<typeof CommitSchema>;
export type ContributionDay = z.infer<typeof ContributionDaySchema>;
export type ContributionCalendar = z.infer<typeof ContributionCalendarSchema>;
export type OneStats = z.infer<typeof OneStatsSchema>;
export type Stats = z.infer<typeof StatsSchema>;
