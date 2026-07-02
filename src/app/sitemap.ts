import { getSiteUrl } from "@/shared/lib/site-metadata";

import type { MetadataRoute } from "next";

const PUBLIC_PATHS = ["/", "/privacy", "/terms"] as const;

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();

  return PUBLIC_PATHS.map((path) => ({
    url: new URL(path, `${siteUrl}/`).toString(),
    lastModified,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.5,
  }));
}
