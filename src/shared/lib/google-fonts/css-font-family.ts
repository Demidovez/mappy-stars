export function cssFontFamilyValue(family: string): string {
  const trimmed = family.trim();

  if (!trimmed) {
    return "inherit";
  }

  if (/[^a-zA-Z0-9-]/.test(trimmed)) {
    return `"${trimmed.replace(/"/g, '\\"')}", sans-serif`;
  }

  return `${trimmed}, sans-serif`;
}
