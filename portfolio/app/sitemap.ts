import type { MetadataRoute } from "next";
import { getPosts, getProfile, getProjects } from "@/lib/data";
import { PAGES } from "@/lib/nav";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, allProjects] = await Promise.all([getProfile(), getProjects()]);
  const now = new Date();
  const posts = getPosts();

  const pages = [PAGES.home, PAGES.projects, PAGES.work, PAGES.about, PAGES.now, ...(posts.length ? [PAGES.writing] : [])].map((p) => ({
    url: `${site.siteUrl}${p.href === "/" ? "" : p.href}`,
    lastModified: now,
    changeFrequency: (p.href === "/" || p.href === "/now" ? "weekly" : "monthly") as "weekly" | "monthly",
    priority: p.href === "/" ? 1 : 0.7,
  }));

  const projects = allProjects.map((p) => ({
    url: `${site.siteUrl}/projects/${p.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: p.featured ? 0.8 : 0.5,
  }));

  const postUrls = posts.map((p) => ({
    url: `${site.siteUrl}/writing/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  return [...pages, ...projects, ...postUrls];
}
