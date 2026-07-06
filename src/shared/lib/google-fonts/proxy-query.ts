const ALLOWED_QUERY_KEYS = new Set(["family", "text", "display", "subset", "axis", "sort"]);
const MAX_FAMILY_PARAM_LENGTH = 200;
const FAMILY_PARAM_PATTERN = /^[a-zA-Z0-9+:_@\-.]+$/;

export function normalizeGoogleFontFamilyParam(family: string): null | string {
  const trimmed = family.trim();

  if (!trimmed || trimmed.length > MAX_FAMILY_PARAM_LENGTH) {
    return null;
  }

  const encoded = trimmed.replace(/\s+/g, "+");

  if (!FAMILY_PARAM_PATTERN.test(encoded)) {
    return null;
  }

  return trimmed;
}

export function buildGoogleFontsProxyUpstreamQuery(searchParams: URLSearchParams): null | string {
  const rawFamily = searchParams.get("family");
  const family = rawFamily ? normalizeGoogleFontFamilyParam(rawFamily) : null;

  if (!family) {
    return null;
  }

  const filtered = new URLSearchParams();

  filtered.set("family", family);

  for (const [key, value] of searchParams.entries()) {
    if (key === "family" || !ALLOWED_QUERY_KEYS.has(key) || !value.trim()) {
      continue;
    }

    filtered.set(key, value);
  }

  return filtered.toString();
}
