import type { CanvasFrameRectGeometry } from "./canvas-frame-geometry";

export type CanvasFrameFilledPath = {
  d: string;
};

export type CanvasFrameStrokePath = {
  d: string;
  strokeDasharray: string;
  strokeLinecap: "butt";
  strokeWidth: number;
};

export type CanvasFrameDashedStrokeSpec = {
  fills: CanvasFrameFilledPath[];
  strokes: CanvasFrameStrokePath[];
};

const MIN_DASH_PX = 3;
const MIN_GAP_PX = 2;

export function fitCornerAlignedDashPattern(
  pathLength: number,
  targetDash: number,
  targetGap: number,
): { dash: number; gap: number } {
  const dash = Math.max(MIN_DASH_PX, targetDash);
  const desiredGap = Math.max(MIN_GAP_PX, targetGap);

  if (pathLength <= 0) {
    return { dash, gap: desiredGap };
  }

  if (pathLength <= dash) {
    return { dash: pathLength, gap: desiredGap };
  }

  const targetPeriod = dash + desiredGap;
  const gapCount = Math.max(1, Math.round((pathLength - dash) / targetPeriod));
  const gap = Math.max(MIN_GAP_PX, (pathLength - dash) / gapCount - dash);

  return { dash, gap };
}

function sharpCornerFill(x: number, y: number, strokeWidth: number): string {
  const half = strokeWidth / 2;

  return `M ${x - half} ${y - half} h ${strokeWidth} v ${strokeWidth} h ${-strokeWidth} Z`;
}

function quarterAnnulusFill(
  centerX: number,
  centerY: number,
  radius: number,
  strokeWidth: number,
  corner: "bl" | "br" | "tl" | "tr",
): string {
  const half = strokeWidth / 2;
  const outerRadius = radius + half;
  const innerRadius = Math.max(0, radius - half);

  switch (corner) {
    case "tr":
      return `M ${centerX} ${centerY - outerRadius} A ${outerRadius} ${outerRadius} 0 0 1 ${centerX + outerRadius} ${centerY} L ${centerX + innerRadius} ${centerY} A ${innerRadius} ${innerRadius} 0 0 0 ${centerX} ${centerY - innerRadius} Z`;
    case "br":
      return `M ${centerX + outerRadius} ${centerY} A ${outerRadius} ${outerRadius} 0 0 1 ${centerX} ${centerY + outerRadius} L ${centerX} ${centerY + innerRadius} A ${innerRadius} ${innerRadius} 0 0 0 ${centerX + innerRadius} ${centerY} Z`;
    case "bl":
      return `M ${centerX} ${centerY + outerRadius} A ${outerRadius} ${outerRadius} 0 0 1 ${centerX - outerRadius} ${centerY} L ${centerX - innerRadius} ${centerY} A ${innerRadius} ${innerRadius} 0 0 0 ${centerX} ${centerY - innerRadius} Z`;
    case "tl":
      return `M ${centerX - outerRadius} ${centerY} A ${outerRadius} ${outerRadius} 0 0 1 ${centerX} ${centerY - outerRadius} L ${centerX} ${centerY - innerRadius} A ${innerRadius} ${innerRadius} 0 0 0 ${centerX - innerRadius} ${centerY} Z`;
  }
}

function buildCornerFills(geometry: CanvasFrameRectGeometry, strokeWidth: number): CanvasFrameFilledPath[] {
  const { x, y, width, height, rx } = geometry;
  const radius = Math.max(0, rx);

  if (radius <= 0) {
    return [
      { d: sharpCornerFill(x, y, strokeWidth) },
      { d: sharpCornerFill(x + width, y, strokeWidth) },
      { d: sharpCornerFill(x + width, y + height, strokeWidth) },
      { d: sharpCornerFill(x, y + height, strokeWidth) },
    ];
  }

  return [
    { d: quarterAnnulusFill(x + radius, y + radius, radius, strokeWidth, "tl") },
    { d: quarterAnnulusFill(x + width - radius, y + radius, radius, strokeWidth, "tr") },
    { d: quarterAnnulusFill(x + width - radius, y + height - radius, radius, strokeWidth, "br") },
    { d: quarterAnnulusFill(x + radius, y + height - radius, radius, strokeWidth, "bl") },
  ];
}

function dashedStraightSegments(
  geometry: CanvasFrameRectGeometry,
  strokeWidth: number,
): Array<{ d: string; length: number }> {
  const { x, y, width, height, rx } = geometry;
  const radius = Math.max(0, rx);
  const inset = strokeWidth / 2;

  if (radius <= 0) {
    return [
      { d: `M ${x + inset} ${y} L ${x + width - inset} ${y}`, length: width - strokeWidth },
      { d: `M ${x + width} ${y + inset} L ${x + width} ${y + height - inset}`, length: height - strokeWidth },
      { d: `M ${x + width - inset} ${y + height} L ${x + inset} ${y + height}`, length: width - strokeWidth },
      { d: `M ${x} ${y + height - inset} L ${x} ${y + inset}`, length: height - strokeWidth },
    ];
  }

  const topLength = Math.max(0, width - 2 * radius - strokeWidth);
  const sideLength = Math.max(0, height - 2 * radius - strokeWidth);

  return [
    { d: `M ${x + radius + inset} ${y} L ${x + width - radius - inset} ${y}`, length: topLength },
    {
      d: `M ${x + width} ${y + radius + inset} L ${x + width} ${y + height - radius - inset}`,
      length: sideLength,
    },
    {
      d: `M ${x + width - radius - inset} ${y + height} L ${x + radius + inset} ${y + height}`,
      length: topLength,
    },
    { d: `M ${x} ${y + height - radius - inset} L ${x} ${y + radius + inset}`, length: sideLength },
  ];
}

export function buildCornerAlignedDashedStrokePaths(
  geometry: CanvasFrameRectGeometry,
  strokeWidth: number,
  targetDash: number,
  targetGap: number,
): CanvasFrameDashedStrokeSpec {
  const fills = buildCornerFills(geometry, strokeWidth);

  const strokes = dashedStraightSegments(geometry, strokeWidth)
    .filter((segment) => segment.length > 0)
    .map((segment) => {
      const { dash, gap } = fitCornerAlignedDashPattern(segment.length, targetDash, targetGap);

      return {
        d: segment.d,
        strokeWidth,
        strokeDasharray: `${dash} ${gap}`,
        strokeLinecap: "butt" as const,
      };
    });

  return { fills, strokes };
}
