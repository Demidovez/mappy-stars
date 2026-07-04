import { getSiteUrl } from "@/shared/lib/site-metadata";

import type { MetadataRoute } from "next";

const PUBLIC_PATHS = ["/", "/privacy", "/terms"] as const;
/**
 * Static last-modified date for the marketing pages. Bump this when the content of
 * `/`, `/privacy`, or `/terms` actually changes — using `new Date()` here would emit a
 * fresh timestamp on every regeneration, which is meaningless to crawlers (M16).
 */
const LAST_CONTENT_UPDATE = "2026-07-04";

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const lastModified = LAST_CONTENT_UPDATE;

  return PUBLIC_PATHS.map((path) => ({
    url: new URL(path, `${siteUrl}/`).toString(),
    lastModified,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.5,
  }));
}
