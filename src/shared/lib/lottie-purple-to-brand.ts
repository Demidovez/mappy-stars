/** Teal anchor for Lottie remap (lighter than page text #00373e so fills read clearly). */
const DEFAULT_BRAND = "#1f7580";
/** Lighter teal for highlights in remapped purple areas. */
const LIGHT_BRAND_TINT: [number, number, number] = [198 / 255, 232 / 255, 236 / 255];

function hexToRgb01(hex: string): [number, number, number] {
  const raw = hex.trim().replace("#", "");

  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;

  const n = Number.parseInt(full, 16);

  if (Number.isNaN(n)) {
    return hexToRgb01(DEFAULT_BRAND);
  }

  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** HSL with h in degrees 0–360, s and l in 0–1. */
function rgb01ToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (d > 1e-8) {
    s = l > 0 && l < 1 ? d / (1 - Math.abs(2 * l - 1)) : 0;

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      default:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return [h * 360, s, l];
}

/** Blue-violet through purple (excludes skin/orange and brand teal ~186°). */
function isPurpleFamily(h: number, s: number, l: number): boolean {
  if (s < 0.08) {
    return false;
  }

  if (l < 0.02 || l > 0.99) {
    return false;
  }

  return h >= 200 && h <= 320;
}

/** Periwinkle / indigo where B dominates (teal #00373e ~186° stays out of this band). */
function isBluePurpleByChannel(r: number, g: number, b: number): boolean {
  if (b < 0.45) {
    return false;
  }

  if (b < r + 0.1 || b < g + 0.06) {
    return false;
  }

  if (r > 0.92 && g > 0.92 && b > 0.92) {
    return false;
  }

  const [h, s] = rgb01ToHsl(r, g, b);

  return h >= 185 && h <= 230 && s >= 0.12;
}

function isPurpleish(r: number, g: number, b: number, a: number): boolean {
  if (a < 0.05) {
    return false;
  }

  const [h, s, l] = rgb01ToHsl(r, g, b);

  if (isPurpleFamily(h, s, l)) {
    return true;
  }

  return isBluePurpleByChannel(r, g, b);
}

function remappedPurpleRgb(
  r: number,
  g: number,
  b: number,
  a: number,
  brand: [number, number, number],
): [number, number, number, number] {
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const t = Math.max(0, Math.min(1, lum));

  return [
    brand[0] * (1 - t) + LIGHT_BRAND_TINT[0] * t,
    brand[1] * (1 - t) + LIGHT_BRAND_TINT[1] * t,
    brand[2] * (1 - t) + LIGHT_BRAND_TINT[2] * t,
    a,
  ];
}

function isStaticColor(c: Record<string, unknown>): c is { a: 0; k: [number, number, number, number] } {
  if (c.a !== 0) {
    return false;
  }

  const { k } = c;

  return Array.isArray(k) && k.length === 4 && k.every((v) => typeof v === "number");
}

function isStaticGradientStops(gk: Record<string, unknown>): gk is { a: 0; k: number[] } {
  if (gk.a !== 0) {
    return false;
  }

  const { k } = gk;

  return Array.isArray(k) && k.length >= 8 && k.length % 4 === 0 && k.every((v) => typeof v === "number");
}

function remapFillStrokeColor(o: Record<string, unknown>, brand: [number, number, number]): void {
  if (!(o.ty === "fl" || o.ty === "st") || !o.c || typeof o.c !== "object") {
    return;
  }

  const c = o.c as Record<string, unknown>;

  if (!isStaticColor(c)) {
    return;
  }

  const [r, g, b, a] = c.k;

  if (isPurpleish(r, g, b, a)) {
    c.k = remappedPurpleRgb(r, g, b, a, brand);
  }
}

function remapGradientFill(o: Record<string, unknown>, brand: [number, number, number]): void {
  if (o.ty !== "gf" || !o.g || typeof o.g !== "object") {
    return;
  }

  const g = o.g as Record<string, unknown>;
  const gk = g.k;

  if (!gk || typeof gk !== "object" || !isStaticGradientStops(gk as Record<string, unknown>)) {
    return;
  }

  const wrap = gk as { a: 0; k: number[] };
  const next = [...wrap.k];

  for (let i = 0; i + 4 <= next.length; i += 4) {
    const r = next[i + 1];
    const gv = next[i + 2];
    const b = next[i + 3];

    if (typeof r !== "number" || typeof gv !== "number" || typeof b !== "number") {
      continue;
    }

    if (isPurpleish(r, gv, b, 1)) {
      const [nr, ng, nb] = remappedPurpleRgb(r, gv, b, 1, brand);

      next[i + 1] = nr;
      next[i + 2] = ng;
      next[i + 3] = nb;
    }
  }

  wrap.k = next;
}

/**
 * Replaces blue-violet / purple in vector fills, strokes, and gradient fills
 * (`ty: "gf"`), leaving other colors unchanged.
 */
export function remapLottiePurplesToBrand(animationData: unknown, brandHex: string = DEFAULT_BRAND): unknown {
  const brand = hexToRgb01(brandHex);
  const root = structuredClone(animationData) as Record<string, unknown>;

  const visit = (node: unknown): void => {
    if (node === null || node === undefined) {
      return;
    }

    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item);
      }

      return;
    }

    if (typeof node !== "object") {
      return;
    }

    const o = node as Record<string, unknown>;

    remapFillStrokeColor(o, brand);
    remapGradientFill(o, brand);

    for (const v of Object.values(o)) {
      visit(v);
    }
  };

  visit(root);

  return root;
}

/**
 * Some Bodymovin / Limber shapes still emit `rgb(...)` on SVG nodes after load.
 * Walk the rendered Lottie container and recolor purple-ish fills / gradient stops.
 */
export function recolorLottieSvgPurplesToBrand(root: HTMLElement | null, brandHex: string = DEFAULT_BRAND): void {
  if (!root || typeof document === "undefined") {
    return;
  }

  const brand = hexToRgb01(brandHex);

  const patchRgbAttr = (raw: null | string): null | string => {
    if (!raw) {
      return null;
    }

    const trimmed = raw.trim();
    const m = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/i);

    if (!m) {
      return null;
    }

    let r = Number(m[1]);
    let g = Number(m[2]);
    let b = Number(m[3]);

    if (r > 1 || g > 1 || b > 1) {
      r /= 255;
      g /= 255;
      b /= 255;
    }

    if (!isPurpleish(r, g, b, 1)) {
      return null;
    }

    const [nr, ng, nb] = remappedPurpleRgb(r, g, b, 1, brand);

    return `rgb(${Math.round(nr * 255)}, ${Math.round(ng * 255)}, ${Math.round(nb * 255)})`;
  };

  root.querySelectorAll<HTMLElement>("[fill]").forEach((el) => {
    const f = el.getAttribute("fill");

    if (!f || f.startsWith("url(")) {
      return;
    }

    const next = patchRgbAttr(f);

    if (next) {
      el.setAttribute("fill", next);
    }
  });

  root.querySelectorAll("stop").forEach((el) => {
    const c = el.getAttribute("stop-color");
    const next = patchRgbAttr(c);

    if (next) {
      el.setAttribute("stop-color", next);
    }
  });
}
