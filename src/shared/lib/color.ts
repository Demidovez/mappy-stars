const HEX3 = /^#([0-9a-f]{3})$/i;
const HEX6 = /^#([0-9a-f]{6})$/i;
const HEX8 = /^#([0-9a-f]{8})$/i;

export function parseHexColor(input: string): null | {
  a: number;
  b: number;
  g: number;
  r: number;
} {
  if (typeof input !== "string") {
    return null;
  }

  let s = input.trim();

  if (!s.startsWith("#")) {
    s = `#${s}`;
  }

  if (HEX3.test(s)) {
    const match = s.match(HEX3);

    if (!match) {
      return null;
    }

    const h = match[1];

    if (h === undefined) {
      return null;
    }

    const full = h.replace(/(.)/g, "$1$1");

    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
      a: 1,
    };
  }

  if (HEX6.test(s)) {
    const h = s.slice(1);

    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }

  if (HEX8.test(s)) {
    const h = s.slice(1);
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const ai = parseInt(h.slice(6, 8), 16);

    return { r, g, b, a: ai / 255 };
  }

  return null;
}

/** Expands 3- or 6-digit hex body (no `#`) to six digits, or returns null if invalid. */
export function expandHexDigits(digits: string): null | string {
  const upper = digits
    .trim()
    .toUpperCase()
    .replace(/[^0-9A-F]/g, "");

  if (upper.length === 3) {
    return upper
      .split("")
      .map((character) => character + character)
      .join("");
  }

  if (upper.length === 6) {
    return upper;
  }

  return null;
}

export function formatHexColor(r: number, g: number, b: number, a: number): string {
  const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
  const R = Math.round(clamp(r, 0, 255));
  const G = Math.round(clamp(g, 0, 255));
  const B = Math.round(clamp(b, 0, 255));
  const A = clamp(a, 0, 1);
  const rs = R.toString(16).padStart(2, "0");
  const gs = G.toString(16).padStart(2, "0");
  const bs = B.toString(16).padStart(2, "0");

  if (A >= 1 - 1 / 255) {
    return `#${rs}${gs}${bs}`;
  }

  const as = Math.round(A * 255)
    .toString(16)
    .padStart(2, "0");

  return `#${rs}${gs}${bs}${as}`;
}

export function normalizeColorString(input: string, fallback: string): string {
  const p = parseHexColor(input);

  if (!p) {
    return fallback;
  }

  return formatHexColor(p.r, p.g, p.b, p.a);
}

/** True when both strings parse as the same RGBA hex (case / # / alpha form agnostic). */
export function hexColorsEqual(a: string, b: string): boolean {
  const pa = parseHexColor(a);
  const pb = parseHexColor(b);

  if (!pa || !pb) {
    return a === b;
  }

  return formatHexColor(pa.r, pa.g, pa.b, pa.a) === formatHexColor(pb.r, pb.g, pb.b, pb.a);
}

/** Default editor selection accent (`#2198ed`). */
export const EDITOR_SELECTION_ACCENT_RGB = {
  r: 33,
  g: 152,
  b: 237,
} as const;

/**
 * Neutral backdrop for premultiplying semi-transparent poster colors when
 * comparing to the selection accent (between light/dark editor chrome).
 */
const POSTER_COLOR_BLEND_BACKDROP_RGB = { r: 135, g: 135, b: 135 } as const;
/** Max Euclidean distance in RGB (0–255) to treat poster bg as "same family" as the accent blue. */
const EDITOR_SELECTION_ACCENT_DISTANCE_THRESHOLD = 78;

/**
 * True when the poster background is close to the default blue selection
 * chrome so a light outline reads better (e.g. white border on blue canvas).
 */
function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (channel: number) => {
    const s = channel / 255;

    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };

  const R = toLinear(r);
  const G = toLinear(g);
  const B = toLinear(b);

  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function rgbDistance(a: { b: number; g: number; r: number }, b: { b: number; g: number; r: number }): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;

  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Spinner color for star-map preview loading: white on black, black on white,
 * inverted RGB for other backgrounds (falls back to white/black when inversion is too subtle).
 */
export function starMapPreviewLoaderColor(backgroundColor: string): string {
  const parsed = parseHexColor(backgroundColor);

  if (!parsed) {
    return "#ffffff";
  }

  const { r, g, b, a } = parsed;
  const compR = Math.round(r * a);
  const compG = Math.round(g * a);
  const compB = Math.round(b * a);
  const luminance = relativeLuminance(compR, compG, compB);

  if (luminance <= 0.1) {
    return "#ffffff";
  }

  if (luminance >= 0.9) {
    return "#000000";
  }

  const original = { r: compR, g: compG, b: compB };
  const inverted = { r: 255 - compR, g: 255 - compG, b: 255 - compB };

  if (rgbDistance(original, inverted) < 48) {
    return luminance > 0.5 ? "#000000" : "#ffffff";
  }

  return formatHexColor(inverted.r, inverted.g, inverted.b, 1);
}

export function isPosterBackgroundSimilarToEditorSelectionAccent(posterBackground: string): boolean {
  const p = parseHexColor(posterBackground);

  if (!p) {
    return false;
  }

  const { r, g, b, a } = p;
  const { r: br, g: bg, b: bb } = POSTER_COLOR_BLEND_BACKDROP_RGB;
  const compR = Math.round(r * a + br * (1 - a));
  const compG = Math.round(g * a + bg * (1 - a));
  const compB = Math.round(b * a + bb * (1 - a));
  const dr = compR - EDITOR_SELECTION_ACCENT_RGB.r;
  const dg = compG - EDITOR_SELECTION_ACCENT_RGB.g;
  const db = compB - EDITOR_SELECTION_ACCENT_RGB.b;

  return Math.sqrt(dr * dr + dg * dg + db * db) <= EDITOR_SELECTION_ACCENT_DISTANCE_THRESHOLD;
}
