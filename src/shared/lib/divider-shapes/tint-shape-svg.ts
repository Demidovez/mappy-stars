const UNSAFE_SVG_PATTERNS = [/<script\b/i, /<foreignObject\b/i, /\bon[a-z]+\s*=/i];

export function assertDividerShapeSvgSafe(svg: string): void {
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

export function tintDividerShapeSvg(svg: string, color: string, opacityPercent: number): string {
  const trimmed = svg.trim();

  assertDividerShapeSvgSafe(trimmed);

  const opacity = opacityPercent / 100;
  const tinted = replacePaintAttributes(trimmed, color);

  return applyRootOpacity(tinted, opacity);
}

export function scaleTintedDividerShapeSvg(
  tintedSvg: string,
  width: number,
  height: number,
  offsetX = 0,
  offsetY = 0,
): string {
  const inner = tintedSvg.replace(/^<svg[^>]*>/i, "").replace(/<\/svg>\s*$/i, "");

  return `
    <svg
      x="${offsetX}"
      y="${offsetY}"
      width="${width}"
      height="${height}"
      viewBox="0 0 ${width} ${height}"
      preserveAspectRatio="none"
      overflow="visible"
    >
      <svg width="100%" height="100%" preserveAspectRatio="none">
        ${inner}
      </svg>
    </svg>
  `.trim();
}
