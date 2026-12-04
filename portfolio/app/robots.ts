import type { MetadataRoute } from "next";
import { getSnapshotProfile } from "@/lib/data/profile";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${getSnapshotProfile().siteUrl}/sitemap.xml`,
  };
}
