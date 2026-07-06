import { type NextRequest, NextResponse } from "next/server";

import { fetchGoogleFontStylesheetCss } from "@/shared/lib/google-fonts/fetch-stylesheet";
import { buildGoogleFontsProxyUpstreamQuery } from "@/shared/lib/google-fonts/proxy-query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROXY_CACHE_CONTROL = "public, max-age=31536000, immutable";

function emptyStylesheetResponse(comment: string): NextResponse {
  return new NextResponse(`/* ${comment} */\n`, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/css; charset=utf-8",
    },
  });
}

export async function GET(request: NextRequest) {
  const upstreamQuery = buildGoogleFontsProxyUpstreamQuery(request.nextUrl.searchParams);

  if (!upstreamQuery) {
    return emptyStylesheetResponse("invalid font family");
  }

  const userAgent = request.headers.get("user-agent") ?? "Mozilla/5.0";
  const css = await fetchGoogleFontStylesheetCss(upstreamQuery, userAgent);

  if (!css) {
    return emptyStylesheetResponse("font stylesheet unavailable");
  }

  return new NextResponse(css, {
    headers: {
      "Cache-Control": PROXY_CACHE_CONTROL,
      "Content-Type": "text/css; charset=utf-8",
    },
  });
}
