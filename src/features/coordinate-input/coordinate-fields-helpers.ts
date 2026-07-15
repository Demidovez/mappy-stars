export function formatStructuredComponentPart(value: number | undefined, mixed: boolean): string {
  if (mixed || value === undefined) {
    return "";
  }

  return String(value);
}

export function parseStructuredComponentPart(raw: string): null | number {
  const trimmed = raw.trim();

  if (!trimmed) {
    return null;
  }

  const value = Number(trimmed.replace(",", "."));

  return Number.isFinite(value) ? value : null;
}

export const structuredCoordinateInputClassName = "w-full min-w-0 px-2 text-center tabular-nums";
