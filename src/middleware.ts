import { NextResponse } from "next/server";

import type { NextRequest } from "next/server";

const MARKETING_CACHE_CONTROL = "public, s-maxage=3600, stale-while-revalidate=86400";
const MARKETING_PATHS = new Set(["/", "/privacy", "/terms", "/llms.txt", "/sitemap.xml", "/robots.txt"]);

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  if (MARKETING_PATHS.has(request.nextUrl.pathname)) {
    response.headers.set("Cache-Control", MARKETING_CACHE_CONTROL);
  }

  return response;
}

export const config = {
  matcher: ["/", "/privacy", "/terms", "/llms.txt", "/sitemap.xml", "/robots.txt"],
};
