import type { MetadataRoute } from "next";
import { getPosts, getProfile, getProjects } from "@/lib/data";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = getProfile();
  const now = new Date();

  const projects = getProjects().map((p) => ({
    url: `${site.siteUrl}/projects/${p.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: p.featured ? 0.8 : 0.5,
  }));

  const posts = getPosts().map((p) => ({
    url: `${site.siteUrl}/writing/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  return [
    { url: site.siteUrl, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${site.siteUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...projects,
    ...posts,
  ];
}
