import { getSiteUrl } from "@/shared/lib/site-metadata";

export const revalidate = 3600;

export function GET(): Response {
  const siteUrl = getSiteUrl();

  const body = [
    `# llms.txt: ${siteUrl}/llms.txt`,
    "",
    "User-Agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /projects",
    "",
    `Host: ${siteUrl}`,
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
