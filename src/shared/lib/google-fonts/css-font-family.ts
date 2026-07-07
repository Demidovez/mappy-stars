export function cssFontFaceFamily(family: string): string {
  const trimmed = family.trim();

  if (!trimmed) {
    return "inherit";
  }

  if (/[^a-zA-Z0-9-]/.test(trimmed)) {
    return `"${trimmed.replace(/"/g, '\\"')}"`;
  }

  return trimmed;
}

export function cssFontFamilyValue(family: string): string {
  const faceFamily = cssFontFaceFamily(family);

  if (faceFamily === "inherit") {
    return "inherit";
  }

  return `${faceFamily}, sans-serif`;
}

export function buildGoogleFontDocumentSpec(family: string, sizePx: number, fontWeight?: number): null | string {
  const faceFamily = cssFontFaceFamily(family);

  if (faceFamily === "inherit") {
    return null;
  }

  const resolvedWeight = fontWeight !== undefined && Number.isFinite(fontWeight) ? fontWeight : 400;

  return `${resolvedWeight} ${sizePx}px ${faceFamily}`;
}
