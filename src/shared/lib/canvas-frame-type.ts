import {
  type CanvasFramePattern,
  coerceCanvasFramePattern,
  DEFAULT_CANVAS_FRAME_PATTERN,
} from "./canvas-frame-pattern";

export const CANVAS_FRAME_TYPES = ["solid", "dashed", "dotted", "double", "nine-slice"] as const;

export type CanvasFrameType = (typeof CANVAS_FRAME_TYPES)[number];

export type CanvasFrameStrokeRect = {
  height: number;
  rx: number;
  ry: number;
  strokeWidth: number;
  width: number;
  x: number;
  y: number;
  strokeDasharray?: string;
  strokeLinecap?: "butt" | "round";
};

export type CanvasFrameLineRenderSpec = {
  kind: "stroke-rects";
  rects: CanvasFrameStrokeRect[];
};

export type CanvasFrameRectGeometry = {
  height: number;
  rx: number;
  ry: number;
  width: number;
  x: number;
  y: number;
};

export function isCanvasFrameType(value: unknown): value is CanvasFrameType {
  return typeof value === "string" && (CANVAS_FRAME_TYPES as readonly string[]).includes(value);
}

export function coerceCanvasFrameType(value: unknown): CanvasFrameType {
  return isCanvasFrameType(value) ? value : "solid";
}

export function isCanvasFrameNineSliceType(type: unknown): boolean {
  return coerceCanvasFrameType(type) === "nine-slice";
}

export function canvasFrameInnerMetrics(
  posterW: number,
  posterH: number,
  inset: number,
  strokeWidth: number,
): { innerH: number; innerW: number; maxCornerRadiusPx: number } {
  const pw = posterW;
  const ph = posterH;
  const sw = strokeWidth;
  const maxInset = Math.max(0, Math.min(pw, ph) / 2 - sw / 2);
  const ins = Math.min(Math.max(0, inset), maxInset);
  const innerW = Math.max(0, pw - 2 * ins - sw);
  const innerH = Math.max(0, ph - 2 * ins - sw);
  const maxCornerRadiusPx = Math.max(0, Math.min(innerW, innerH) / 2);

  return { innerH, innerW, maxCornerRadiusPx };
}

/** 0–100 (% of max corner radius for the frame rect). */
export function coerceCanvasFrameBorderRadiusPercent(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(value)));
}

export function normalizeCanvasFrameBorderRadiusPercent(
  raw: unknown,
  posterW: number,
  posterH: number,
  inset: number,
  strokeWidth: number,
  borderRadiusUnit?: unknown,
): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) {
    return 0;
  }

  const rounded = Math.round(raw);

  if (borderRadiusUnit === "percent") {
    return coerceCanvasFrameBorderRadiusPercent(rounded);
  }

  const { maxCornerRadiusPx } = canvasFrameInnerMetrics(posterW, posterH, inset, strokeWidth);

  if (maxCornerRadiusPx <= 0 || rounded <= 0) {
    return 0;
  }

  return coerceCanvasFrameBorderRadiusPercent((rounded / maxCornerRadiusPx) * 100);
}

export function canvasFrameCornerRadiusPxFromPercent(borderRadiusPercent: number, maxCornerRadiusPx: number): number {
  const percent = coerceCanvasFrameBorderRadiusPercent(borderRadiusPercent);

  return maxCornerRadiusPx * (percent / 100);
}

export function computeCanvasFrameRectGeometry(
  posterW: number,
  posterH: number,
  inset: number,
  strokeWidth: number,
  borderRadiusPercent: number,
): CanvasFrameRectGeometry {
  const sw = strokeWidth;
  const { innerH, innerW, maxCornerRadiusPx } = canvasFrameInnerMetrics(posterW, posterH, inset, sw);
  const ins = Math.min(Math.max(0, inset), Math.max(0, Math.min(posterW, posterH) / 2 - sw / 2));
  const rx = canvasFrameCornerRadiusPxFromPercent(borderRadiusPercent, maxCornerRadiusPx);

  return {
    x: ins + sw / 2,
    y: ins + sw / 2,
    width: innerW,
    height: innerH,
    rx,
    ry: rx,
  };
}

function canvasFrameStrokeDash(
  frameType: CanvasFrameType,
  strokeWidth: number,
  pattern: CanvasFramePattern,
  innerW: number,
  innerH: number,
): Pick<CanvasFrameStrokeRect, "strokeDasharray" | "strokeLinecap"> {
  const avgDim = (innerW + innerH) / 2;
  const sw = strokeWidth;

  if (frameType === "dashed") {
    const dash = Math.max(3, avgDim * (pattern.dashLength / 100));
    const gap = Math.max(2, dash * (pattern.gap / 100));

    return { strokeDasharray: `${dash} ${gap}`, strokeLinecap: "butt" };
  }

  if (frameType === "dotted") {
    const dotGap = Math.max(2, sw * (pattern.gap / 100));

    return { strokeDasharray: `0 ${dotGap}`, strokeLinecap: "round" };
  }

  return {};
}

export function buildCanvasFrameLineSpec(
  posterW: number,
  posterH: number,
  frameType: CanvasFrameType,
  inset: number,
  strokeWidth: number,
  borderRadius: number,
  patternInput: CanvasFramePattern = DEFAULT_CANVAS_FRAME_PATTERN,
): CanvasFrameLineRenderSpec {
  const pattern = coerceCanvasFramePattern(patternInput);
  const geometry = computeCanvasFrameRectGeometry(posterW, posterH, inset, strokeWidth, borderRadius);
  const dash = canvasFrameStrokeDash(frameType, strokeWidth, pattern, geometry.width, geometry.height);

  if (frameType === "double") {
    const lineStroke = Math.max(1, strokeWidth * (pattern.lineWeight / 100));
    const gap = Math.max(1, strokeWidth * (pattern.lineGap / 100));
    const outer = computeCanvasFrameRectGeometry(posterW, posterH, inset, lineStroke, borderRadius);
    const innerInset = inset + lineStroke + gap;
    const inner = computeCanvasFrameRectGeometry(posterW, posterH, innerInset, lineStroke, borderRadius);

    return {
      kind: "stroke-rects",
      rects: [
        { ...outer, strokeWidth: lineStroke },
        { ...inner, strokeWidth: lineStroke },
      ],
    };
  }

  return {
    kind: "stroke-rects",
    rects: [{ ...geometry, strokeWidth, ...dash }],
  };
}

export function canvasFrameLineSpecToSvg(spec: CanvasFrameLineRenderSpec, color: string, opacity: number): string {
  return spec.rects
    .map((rect) => {
      const dash = rect.strokeDasharray ? ` stroke-dasharray="${rect.strokeDasharray}"` : "";
      const linecap = rect.strokeLinecap ? ` stroke-linecap="${rect.strokeLinecap}"` : "";

      return `
        <rect
          x="${rect.x}"
          y="${rect.y}"
          width="${rect.width}"
          height="${rect.height}"
          rx="${rect.rx}"
          ry="${rect.ry}"
          fill="none"
          stroke="${color}"
          stroke-width="${rect.strokeWidth}"
          opacity="${opacity}"${dash}${linecap}
        />
      `.trim();
    })
    .join("\n");
}

export type { CanvasFramePattern } from "./canvas-frame-pattern";
export {
  CANVAS_FRAME_PATTERN_FIELDS_BY_TYPE,
  CANVAS_FRAME_PATTERN_FIELD_LIMITS,
  coerceCanvasFramePattern,
  DEFAULT_CANVAS_FRAME_PATTERN,
} from "./canvas-frame-pattern";
export type { CanvasFramePatternField } from "./canvas-frame-pattern";
