/**
 * Builds a display name for a duplicated layer: if the source ends with optional
 * whitespace and `(digits)`, the number is incremented; otherwise appends ` (2)`.
 */
export function nextDuplicateElementName(sourceName: string): string {
  const m = sourceName.match(/^(.*?)(\s*\((\d+)\))$/);

  if (m) {
    const base = m[1] ?? "";
    const n = Number.parseInt(m[3] ?? "", 10);

    if (!Number.isFinite(n)) {
      return `${sourceName} (2)`;
    }

    return `${base} (${n + 1})`;
  }

  return `${sourceName} (2)`;
}
