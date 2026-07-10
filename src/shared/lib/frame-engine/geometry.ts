/** Axis-aligned rectangle in a single coordinate space (poster px unless noted). */
export interface Rect {
  height: number;
  width: number;
  x: number;
  y: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

/** Per-side offsets, e.g. the gap between the canvas edge and the frame band. */
export interface Inset {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

/** A length expressed as absolute px, a percentage of a reference length, or "auto". */
export type Length = "auto" | `${number}%` | number;

export const ZERO_INSET: Inset = { top: 0, right: 0, bottom: 0, left: 0 };

/** Coerce a number or partial {top,right,bottom,left} into a full {@link Inset}. */
export function toInset(value: Inset | number | undefined): Inset {
  if (value === undefined) {
    return ZERO_INSET;
  }

  if (typeof value === "number") {
    const v = Number.isFinite(value) ? value : 0;

    return { top: v, right: v, bottom: v, left: v };
  }

  return {
    top: Number.isFinite(value.top) ? value.top : 0,
    right: Number.isFinite(value.right) ? value.right : 0,
    bottom: Number.isFinite(value.bottom) ? value.bottom : 0,
    left: Number.isFinite(value.left) ? value.left : 0,
  };
}

/**
 * Resolve a {@link Length} against a reference length.
 * - number → px as-is
 * - "N%"   → N/100 * reference
 * - "auto" / invalid → `auto`
 */
export function resolveLength(value: Length | undefined, reference: number, auto: number): number {
  if (value === undefined || value === "auto") {
    return auto;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : auto;
  }

  const match = /^(-?\d+(?:\.\d+)?)%$/.exec(value.trim());

  if (match?.[1] !== undefined) {
    return (Number.parseFloat(match[1]) / 100) * reference;
  }

  const parsed = Number.parseFloat(value);

  return Number.isFinite(parsed) ? parsed : auto;
}

/** Shrink a rect inward by an inset. Never produces negative width/height. */
export function insetRect(rect: Rect, inset: Inset): Rect {
  const width = Math.max(0, rect.width - inset.left - inset.right);
  const height = Math.max(0, rect.height - inset.top - inset.bottom);

  return { x: rect.x + inset.left, y: rect.y + inset.top, width, height };
}

/** Shrink a rect inward by a uniform amount on all four sides. */
export function deflateRect(rect: Rect, amount: number): Rect {
  return insetRect(rect, { top: amount, right: amount, bottom: amount, left: amount });
}
