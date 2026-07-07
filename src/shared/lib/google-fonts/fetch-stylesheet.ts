const GOOGLE_FONTS_CSS_ORIGIN = "https://fonts.googleapis.com/css2";
const GSTATIC_FONT_URL_PATTERN = /url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/;

export async function fetchGoogleFontStylesheetCss(upstreamQuery: string, userAgent: string): Promise<null | string> {
  const attempts = buildUpstreamQueryAttempts(upstreamQuery);

  for (const query of attempts) {
    const css = await fetchSingleGoogleFontStylesheet(query, userAgent);

    if (css) {
      return css;
    }
  }

  return null;
}

export function buildUpstreamQueryAttempts(upstreamQuery: string): string[] {
  const attempts = [upstreamQuery];
  const params = new URLSearchParams(upstreamQuery);

  if (!params.has("text")) {
    return attempts;
  }

  const withoutText = new URLSearchParams();

  for (const [key, value] of params.entries()) {
    if (key === "text") {
      continue;
    }

    withoutText.append(key, value);
  }

  if (withoutText.has("family")) {
    attempts.push(withoutText.toString());
  }

  return attempts;
}

export function extractGoogleFontFileUrl(css: string): null | string {
  const match = css.match(GSTATIC_FONT_URL_PATTERN);

  return match?.[1]?.replace(/['"]/g, "") ?? null;
}

async function fetchSingleGoogleFontStylesheet(query: string, userAgent: string): Promise<null | string> {
  const upstreamUrl = `${GOOGLE_FONTS_CSS_ORIGIN}?${query}`;

  const upstream = await fetch(upstreamUrl, {
    headers: { "User-Agent": userAgent },
    next: { revalidate: 86_400 },
  });

  if (!upstream.ok) {
    return null;
  }

  const css = await upstream.text();

  if (!css.includes("@font-face")) {
    return null;
  }

  const params = new URLSearchParams(query);

  if (params.has("text") && !(await subsetFontFileIsUsable(css, userAgent))) {
    return null;
  }

  return css;
}

async function subsetFontFileIsUsable(css: string, userAgent: string): Promise<boolean> {
  const match = css.match(GSTATIC_FONT_URL_PATTERN);

  if (!match?.[1]) {
    return true;
  }

  const fontUrl = match[1].replace(/['"]/g, "");

  const fontResponse = await fetch(fontUrl, {
    headers: { "User-Agent": userAgent },
    next: { revalidate: 86_400 },
  });

  if (!fontResponse.ok) {
    return false;
  }

  const contentLength = fontResponse.headers.get("content-length");

  if (contentLength === "0") {
    return false;
  }

  if (contentLength !== null) {
    return Number(contentLength) > 0;
  }

  const bytes = await fontResponse.arrayBuffer();

  return bytes.byteLength > 0;
}
