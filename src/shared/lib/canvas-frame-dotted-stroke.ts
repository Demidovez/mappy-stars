import type { CanvasFrameRectGeometry } from "./canvas-frame-geometry";

export type CanvasFrameDot = {
  cx: number;
  cy: number;
  r: number;
};

const MIN_DOT_GAP_PX = 2;

type LineSegment = {
  kind: "line";
  length: number;
  x1: number;
  x2: number;
  y1: number;
  y2: number;
};

type ArcSegment = {
  cx: number;
  cy: number;
  endAngle: number;
  kind: "arc";
  length: number;
  radius: number;
  startAngle: number;
};

type FramePerimeterSegment = ArcSegment | LineSegment;

function dotKey(cx: number, cy: number): string {
  return `${cx.toFixed(3)},${cy.toFixed(3)}`;
}

export function fitUniformDotSpacing(
  segmentLength: number,
  targetSpacing: number,
): { intervalCount: number; spacing: number } {
  if (segmentLength <= 0) {
    return { intervalCount: 0, spacing: targetSpacing };
  }

  const intervalCount = Math.max(1, Math.round(segmentLength / targetSpacing));

  return {
    intervalCount,
    spacing: segmentLength / intervalCount,
  };
}

function framePerimeterSegments(geometry: CanvasFrameRectGeometry): FramePerimeterSegment[] {
  const { x, y, width, height, rx } = geometry;
  const radius = Math.max(0, rx);

  if (radius <= 0) {
    return [
      { kind: "line", x1: x, y1: y, x2: x + width, y2: y, length: width },
      { kind: "line", x1: x + width, y1: y, x2: x + width, y2: y + height, length: height },
      { kind: "line", x1: x + width, y1: y + height, x2: x, y2: y + height, length: width },
      { kind: "line", x1: x, y1: y + height, x2: x, y2: y, length: height },
    ];
  }

  const arcLength = (Math.PI / 2) * radius;
  const horizontal = Math.max(0, width - 2 * radius);
  const vertical = Math.max(0, height - 2 * radius);

  return [
    { kind: "line", x1: x + radius, y1: y, x2: x + width - radius, y2: y, length: horizontal },
    {
      kind: "arc",
      cx: x + width - radius,
      cy: y + radius,
      radius,
      startAngle: -Math.PI / 2,
      endAngle: 0,
      length: arcLength,
    },
    {
      kind: "line",
      x1: x + width,
      y1: y + radius,
      x2: x + width,
      y2: y + height - radius,
      length: vertical,
    },
    {
      kind: "arc",
      cx: x + width - radius,
      cy: y + height - radius,
      radius,
      startAngle: 0,
      endAngle: Math.PI / 2,
      length: arcLength,
    },
    {
      kind: "line",
      x1: x + width - radius,
      y1: y + height,
      x2: x + radius,
      y2: y + height,
      length: horizontal,
    },
    {
      kind: "arc",
      cx: x + radius,
      cy: y + height - radius,
      radius,
      startAngle: Math.PI / 2,
      endAngle: Math.PI,
      length: arcLength,
    },
    { kind: "line", x1: x, y1: y + height - radius, x2: x, y2: y + radius, length: vertical },
    {
      kind: "arc",
      cx: x + radius,
      cy: y + radius,
      radius,
      startAngle: Math.PI,
      endAngle: (3 * Math.PI) / 2,
      length: arcLength,
    },
  ];
}

function dotsAlongLine(segment: LineSegment, intervalCount: number, dotRadius: number): CanvasFrameDot[] {
  const dots: CanvasFrameDot[] = [];

  for (let index = 0; index <= intervalCount; index += 1) {
    const t = index / intervalCount;

    dots.push({
      cx: segment.x1 + (segment.x2 - segment.x1) * t,
      cy: segment.y1 + (segment.y2 - segment.y1) * t,
      r: dotRadius,
    });
  }

  return dots;
}

function dotsAlongArc(segment: ArcSegment, intervalCount: number, dotRadius: number): CanvasFrameDot[] {
  const dots: CanvasFrameDot[] = [];

  for (let index = 0; index <= intervalCount; index += 1) {
    const t = index / intervalCount;
    const angle = segment.startAngle + t * (segment.endAngle - segment.startAngle);

    dots.push({
      cx: segment.cx + segment.radius * Math.cos(angle),
      cy: segment.cy + segment.radius * Math.sin(angle),
      r: dotRadius,
    });
  }

  return dots;
}

export function buildCornerAlignedDottedDots(
  geometry: CanvasFrameRectGeometry,
  strokeWidth: number,
  gapPercent: number,
): CanvasFrameDot[] {
  const targetSpacing = Math.max(strokeWidth + MIN_DOT_GAP_PX, strokeWidth * (gapPercent / 100));
  const dotRadius = strokeWidth / 2;
  const dotMap = new Map<string, CanvasFrameDot>();

  for (const segment of framePerimeterSegments(geometry)) {
    if (segment.length <= 0) {
      continue;
    }

    const { intervalCount } = fitUniformDotSpacing(segment.length, targetSpacing);

    const segmentDots =
      segment.kind === "line"
        ? dotsAlongLine(segment, intervalCount, dotRadius)
        : dotsAlongArc(segment, intervalCount, dotRadius);

    for (const dot of segmentDots) {
      dotMap.set(dotKey(dot.cx, dot.cy), dot);
    }
  }

  return [...dotMap.values()];
}
