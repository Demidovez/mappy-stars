export function encodeGoogleFontFamilyParam(family: string): string {
  return family.trim().replace(/\s+/g, "+");
}

export function encodeGoogleFontTextParam(text: string): string {
  return encodeURIComponent(text);
}

export function googleFontLinkId(family: string, kind: "preview" | "render", fontWeight?: number): string {
  const slug = family
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `google-font-${kind}-${slug || "unknown"}-${fontWeight ?? "all"}`;
}
