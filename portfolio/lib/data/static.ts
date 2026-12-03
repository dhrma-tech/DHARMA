// MDX content reads (content/projects, content/writing, content/bio.mdx), validated with zod.
// No `server-only` here so scripts/index-content.ts (plain Node) can use it too.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parseOrThrow } from "./profile";
import {
  PostFrontmatterSchema,
  ProjectFrontmatterSchema,
  type Post,
  type Project,
  type ProjectCategory,
  type ProjectFrontmatter,
  type ProjectLink,
} from "./schemas";

const root = () => process.cwd();
const PROJECTS_DIR = () => path.join(root(), "content", "projects");
const WRITING_DIR = () => path.join(root(), "content", "writing");

export function getBio(): string {
  return fs.readFileSync(path.join(root(), "content", "bio.mdx"), "utf8");
}

function slugsIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => file.replace(/\.mdx$/, ""));
}

function readMdx(dir: string, slug: string) {
  return matter(fs.readFileSync(path.join(dir, `${slug}.mdx`), "utf8"));
}

function hostOf(url: string) {
  return new URL(url).host.replace(/^www\./, "");
}

/** Named links: "Live: copy-dogg.vercel.app", "Code: dhrma-tech/CopyDogg". Never "Source". */
export function projectLinks(p: Pick<ProjectFrontmatter, "live" | "repo">): ProjectLink[] {
  const links: ProjectLink[] = [];
  if (p.live) links.push({ kind: "live", label: `Live: ${hostOf(p.live)}`, href: p.live });
  if (p.repo) {
    const u = new URL(p.repo);
    const name = u.host === "github.com" ? u.pathname.replace(/^\/|\/$/g, "") : hostOf(p.repo);
    links.push({ kind: "repo", label: `Code: ${name}`, href: p.repo });
  }
  return links;
}

function toProject(slug: string, data: unknown): Project {
  const fm = parseOrThrow(ProjectFrontmatterSchema, data, `content/projects/${slug}.mdx`);
  return { ...fm, slug, links: projectLinks(fm) };
}

/** All projects sorted by `order`, optionally filtered. */
export function getProjects(opts: { featured?: boolean; category?: ProjectCategory } = {}): Project[] {
  return slugsIn(PROJECTS_DIR())
    .map((slug) => toProject(slug, readMdx(PROJECTS_DIR(), slug).data))
    .filter((p) => opts.featured === undefined || p.featured === opts.featured)
    .filter((p) => !opts.category || p.category === opts.category)
    .sort((a, b) => a.order - b.order);
}

/** A single project with its MDX body, or null if the slug doesn't exist. */
export function getProject(slug: string): { project: Project; body: string } | null {
  if (!slugsIn(PROJECTS_DIR()).includes(slug)) return null;
  const { data, content } = readMdx(PROJECTS_DIR(), slug);
  return { project: toProject(slug, data), body: content };
}

function toPost(slug: string, data: Record<string, unknown>): Post {
  // YAML parses bare dates into Date objects; normalise to ISO yyyy-mm-dd.
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : data.date;
  return { ...parseOrThrow(PostFrontmatterSchema, { ...data, date }, `content/writing/${slug}.mdx`), slug };
}

/** All posts, newest first. */
export function getPosts(): Post[] {
  return slugsIn(WRITING_DIR())
    .map((slug) => toPost(slug, readMdx(WRITING_DIR(), slug).data))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(slug: string): { post: Post; body: string } | null {
  if (!slugsIn(WRITING_DIR()).includes(slug)) return null;
  const { data, content } = readMdx(WRITING_DIR(), slug);
  return { post: toPost(slug, data), body: content };
}
