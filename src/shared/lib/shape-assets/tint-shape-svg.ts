const UNSAFE_SVG_PATTERNS = [/<script\b/i, /<foreignObject\b/i, /\bon[a-z]+\s*=/i];

export function assertShapeSvgSafe(svg: string): void {
  for (const pattern of UNSAFE_SVG_PATTERNS) {
    if (pattern.test(svg)) {
      throw new Error("Unsafe SVG content");
    }
  }
}

function replacePaintAttributes(svg: string, color: string): string {
  return svg
    .replace(/\bfill\s*=\s*"(?!none")[^"]*"/gi, `fill="${color}"`)
    .replace(/\bfill\s*=\s*'(?!none')[^']*'/gi, `fill='${color}'`)
    .replace(/\bstroke\s*=\s*"(?!none")[^"]*"/gi, `stroke="${color}"`)
    .replace(/\bstroke\s*=\s*'(?!none')[^']*'/gi, `stroke='${color}'`);
}

function applyRootOpacity(svg: string, opacity: number): string {
  const clamped = Math.min(1, Math.max(0, opacity));

  if (/<svg\b[^>]*\bopacity\s*=/i.test(svg)) {
    return svg.replace(/(<svg\b[^>]*\bopacity\s*=\s*")[^"]*(")/i, `$1${clamped}$2`);
  }

  return svg.replace(/<svg\b/i, `<svg opacity="${clamped}"`);
}

export function tintShapeSvg(svg: string, color: string, opacityPercent: number): string {
  const trimmed = svg.trim();

  assertShapeSvgSafe(trimmed);

  const opacity = opacityPercent / 100;
  const tinted = replacePaintAttributes(trimmed, color);

  return applyRootOpacity(tinted, opacity);
}

function readSvgLengthAttr(attrs: string, name: "height" | "width"): null | number {
  const match =
    attrs.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]+)"`, "i")) ??
    attrs.match(new RegExp(`\\b${name}\\s*=\\s*'([^']+)'`, "i"));

  if (!match) {
    return null;
  }

  const raw = match[1]?.trim() ?? "";

  if (!raw) {
    return null;
  }

  const parsed = Number.parseFloat(raw.replace(/[a-z%]+$/i, ""));

  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function parseShapeSvgViewBox(svg: string): string {
  const openingTagMatch = svg.match(/<svg\b([^>]*)>/i);

  if (!openingTagMatch) {
    return "0 0 1 1";
  }

  const attrs = openingTagMatch[1] ?? "";

  if (!attrs) {
    return "0 0 1 1";
  }

  const viewBoxMatch = attrs.match(/\bviewBox\s*=\s*"([^"]+)"/i) ?? attrs.match(/\bviewBox\s*=\s*'([^']+)'/i);

  if (viewBoxMatch?.[1]) {
    return viewBoxMatch[1].trim();
  }

  const width = readSvgLengthAttr(attrs, "width");
  const height = readSvgLengthAttr(attrs, "height");

  if (width !== null && height !== null) {
    return `0 0 ${width} ${height}`;
  }

  return "0 0 1 1";
}

function aspectRatioFromViewBox(viewBox: string): null | number {
  const parts = viewBox
    .split(/[\s,]+/)
    .map((part) => Number.parseFloat(part))
    .filter((value) => Number.isFinite(value));

  if (parts.length !== 4) {
    return null;
  }

  const viewWidth = parts[2];
  const viewHeight = parts[3];

  if (viewWidth === undefined || viewHeight === undefined || viewWidth <= 0 || viewHeight <= 0) {
    return null;
  }

  return viewWidth / viewHeight;
}

export function shapeSvgAspectRatio(svg: string): number {
  return aspectRatioFromViewBox(parseShapeSvgViewBox(svg)) ?? 1;
}

export function parseRenderableViewBoxRect(
  parts: number[],
): null | { height: number; width: number; x: number; y: number } {
  if (parts.length !== 4) {
    return null;
  }

  const x = parts[0];
  const y = parts[1];
  const width = parts[2];
  const height = parts[3];

  if (x === undefined || y === undefined) {
    return null;
  }

  if (width === undefined || height === undefined) {
    return null;
  }

  if (width <= 0 || height <= 0) {
    return null;
  }

  return { height, width, x, y };
}

/** Extra vertical padding at render time for potrace-style SVGs whose ink bleeds past the declared viewBox. */
function renderViewBoxForShape(svg: string): string {
  const viewBox = parseShapeSvgViewBox(svg);

  const parts = viewBox
    .split(/[\s,]+/)
    .map((part) => Number.parseFloat(part))
    .filter((value) => Number.isFinite(value));

  const rect = parseRenderableViewBoxRect(parts);

  if (!rect) {
    return viewBox;
  }

  const padY = rect.height * 0.0625;

  return `${rect.x} ${rect.y - padY} ${rect.width} ${rect.height + 2 * padY}`;
}

export function stripShapeSvgRoot(svg: string): string {
  return svg
    .trim()
    .replace(/^[\s\S]*?<svg\b[^>]*>/i, "")
    .replace(/<\/svg>\s*$/i, "");
}

type ScaleTintedShapeSvgOptions = {
  /** Defaults to `"xMidYMid meet"` (preserve aspect ratio, letterbox). Pass `"none"` to stretch and fill the box exactly. */
  preserveAspectRatio?: "none" | "xMidYMid meet";
  useRelativeSize?: boolean;
};

export function scaleTintedShapeSvg(
  tintedSvg: string,
  width: number,
  height: number,
  offsetX = 0,
  offsetY = 0,
  options?: ScaleTintedShapeSvgOptions,
): string {
  const viewBox = renderViewBoxForShape(tintedSvg);
  const inner = stripShapeSvgRoot(tintedSvg);
  const sizeAttrs = options?.useRelativeSize ? 'width="100%" height="100%"' : `width="${width}" height="${height}"`;
  const preserveAspectRatio = options?.preserveAspectRatio ?? "xMidYMid meet";

  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      x="${offsetX}"
      y="${offsetY}"
      ${sizeAttrs}
      viewBox="${viewBox}"
      preserveAspectRatio="${preserveAspectRatio}"
      overflow="visible"
    >
      ${inner}
    </svg>
  `.trim();
}

export function parseShapeSvgSourceSize(svg: string): { height: number; width: number } {
  const viewBox = parseShapeSvgViewBox(svg);

  const parts = viewBox
    .split(/[\s,]+/)
    .map((part) => Number.parseFloat(part))
    .filter((value) => Number.isFinite(value));

  const rect = parseRenderableViewBoxRect(parts);

  if (rect) {
    return { height: rect.height, width: rect.width };
  }

  return { height: 400, width: 400 };
}
