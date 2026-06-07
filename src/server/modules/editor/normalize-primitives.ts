export function isPresentFiniteNumber(value: unknown): boolean {
  const isPresent = value !== undefined && value !== null && value !== "";

  return isPresent && Number.isFinite(Number(value));
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) {
    return min;
  }

  return Math.min(Math.max(value, min), max);
}

export function normalizeColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();

  return /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(trimmed) ? trimmed : fallback;
}

export function normalizeDate(value: unknown): string {
  if (typeof value !== "string") {
    return new Date().toISOString().slice(0, 10);
  }

  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : new Date().toISOString().slice(0, 10);
}

// Small coercion helpers keep the per-type normalizers free of inline
// `??` / `typeof` operators (which otherwise inflate cognitive complexity).
export const boolOr = (value: unknown, fallback: boolean): boolean => Boolean(value ?? fallback);
export const numOr = (value: unknown, fallback: number): number => Number(value ?? fallback);
export const strOr = (value: unknown, fallback: string): string => (typeof value === "string" ? value : fallback);
