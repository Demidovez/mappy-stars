const HEX3 = /^#([0-9a-f]{3})$/i;
const HEX6 = /^#([0-9a-f]{6})$/i;
const HEX8 = /^#([0-9a-f]{8})$/i;

export function parseHexColor(input: string): {
  r: number;
  g: number;
  b: number;
  a: number;
} | null {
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
    const r = parseInt(h[0] + h[0], 16);
    const g = parseInt(h[1] + h[1], 16);
    const b = parseInt(h[2] + h[2], 16);
    return { r, g, b, a: 1 };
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

export function formatHexColor(
  r: number,
  g: number,
  b: number,
  a: number,
): string {
  const clamp = (n: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, n));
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
