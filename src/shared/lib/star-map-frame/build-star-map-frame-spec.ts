import { fitUniformDotSpacing } from "@/shared/lib/canvas-frame-dotted-stroke";
import {
  buildCanvasFrameLineSpec,
  type CanvasFrameDot,
  canvasFrameDottedGapPercent,
  type CanvasFrameLineRenderSpec,
  canvasFrameLineSpecToSvg,
  coerceCanvasFramePattern,
} from "@/shared/lib/canvas-frame-type";

import { starMapCustomFrameHoleFraction } from "./catalog";
import { starMapCustomFrameOverflowFraction } from "./custom-frame-params";
import { type StarMapFrameConfig, starMapFrameTypeToCanvasFrameType } from "./frame-config";

import type { StarMapShape } from "@/shared/lib/star-map-config";

export type StarMapFrameStrokeCircle = {
  cx: number;
  cy: number;
  r: number;
  strokeWidth: number;
  strokeDasharray?: string;
  strokeLinecap?: "butt" | "round";
};

export type StarMapFrameRenderSpec =
  | { circles: StarMapFrameStrokeCircle[]; dots: CanvasFrameDot[]; kind: "circle" }
  | {
      kind: "rect";
      spec: CanvasFrameLineRenderSpec;
      /** Shift into element-local coordinates (outward frames are built on an expanded box). */
      translate?: { x: number; y: number };
    };

/** Matches MIN_DOT_GAP_PX in canvas-frame-dotted-stroke (not exported there). */
const MIN_DOT_GAP_PX = 2;

/**
 * Full visual thickness of a line frame (px): the stroke band for single-line types, both lines
 * plus the gap between them for `double`. Offset semantics anchor on the frame's INNER edge, so
 * the outer edge lands at `offset + thickness` past the map edge.
 */
function starMapFrameLineThickness(frame: StarMapFrameConfig): number {
  const pattern = coerceCanvasFramePattern(frame.pattern);
  const sw = frame.strokeWidth;

  if (frame.type === "double") {
    const lineStroke = Math.max(1, sw * (pattern.lineWeight / 100));
    const gap = Math.max(1, sw * (pattern.lineGap / 100));

    return 2 * lineStroke + gap;
  }

  return sw;
}

/**
 * How far past the element box the frame can draw (px). Offset is anchored on the frame's inner
 * edge (`0` = flush against the map edge, positive = away from the map), so line frames always
 * extend `offset + thickness` outward. The editor preview expands the overlay viewBox and the
 * poster-overflow mask by this; the export needs no adjustment (the poster viewBox clips
 * naturally).
 *
 * For custom frames, pass element size so the ring band (from holeFraction) and any star-size
 * overflow past the asset viewBox are included — otherwise the overlay clips the outer ink.
 */
export function starMapFrameOutset(frame: StarMapFrameConfig, elementWidth?: number, elementHeight?: number): number {
  if (frame.type === "none") {
    return 0;
  }

  if (frame.type === "custom") {
    if (
      typeof elementWidth !== "number" ||
      typeof elementHeight !== "number" ||
      elementWidth <= 0 ||
      elementHeight <= 0
    ) {
      // Without element size the ring band past the hole cannot be converted to px.
      return Math.max(0, frame.offset);
    }

    const mapSide = Math.min(elementWidth, elementHeight);
    const holeSide = mapSide + 2 * frame.offset;

    if (holeSide <= 0) {
      return 0;
    }

    const holeFraction = starMapCustomFrameHoleFraction(frame.custom.builtinId);
    const overflowFraction = starMapCustomFrameOverflowFraction(frame.custom.params);
    const targetSide = holeSide / holeFraction;
    // Artwork is assumed to reach the viewBox edge; star-size overflow pads the target box.
    const outerHalf = (targetSide / 2) * (1 + 2 * overflowFraction);

    return Math.max(0, outerHalf - mapSide / 2);
  }

  return Math.max(0, frame.offset + starMapFrameLineThickness(frame));
}

/**
 * Centerline radius for a stroke band whose INNER edge sits `offset` px outside the map circle
 * (the map fills a centered square of side `min(w, h)` — same box the preview and the export
 * `<image … preserveAspectRatio="xMidYMid meet">` use). Negative offsets shift the band inward
 * over the map.
 */
function circleFrameRadius(elementWidth: number, elementHeight: number, offset: number, strokeWidth: number): number {
  return Math.min(elementWidth, elementHeight) / 2 + offset + strokeWidth / 2;
}

function buildCircleFrameSpec(
  elementWidth: number,
  elementHeight: number,
  frame: StarMapFrameConfig,
): StarMapFrameRenderSpec {
  const cx = elementWidth / 2;
  const cy = elementHeight / 2;
  const pattern = coerceCanvasFramePattern(frame.pattern);
  const sw = frame.strokeWidth;
  const circles: StarMapFrameStrokeCircle[] = [];
  const dots: CanvasFrameDot[] = [];

  if (frame.type === "double") {
    const lineStroke = Math.max(1, sw * (pattern.lineWeight / 100));
    const gap = Math.max(1, sw * (pattern.lineGap / 100));
    const innerR = circleFrameRadius(elementWidth, elementHeight, frame.offset, lineStroke);
    const outerR = innerR + lineStroke + gap;

    for (const r of [outerR, innerR]) {
      if (r > 0) {
        circles.push({ cx, cy, r, strokeWidth: lineStroke });
      }
    }

    return { kind: "circle", circles, dots };
  }

  const r = circleFrameRadius(elementWidth, elementHeight, frame.offset, sw);

  if (r <= 0) {
    return { kind: "circle", circles, dots };
  }

  if (frame.type === "dashed") {
    const circumference = 2 * Math.PI * r;
    const targetDash = Math.max(3, 2 * r * (pattern.dashLength / 100));
    const targetGap = Math.max(2, targetDash * (pattern.gap / 100));
    const period = targetDash + targetGap;
    const count = Math.max(1, Math.round(circumference / period));
    // Scale dash+gap so an integer number of periods closes the ring without a partial dash.
    const scale = circumference / (count * period);
    const dash = targetDash * scale;
    const gap = targetGap * scale;

    circles.push({ cx, cy, r, strokeWidth: sw, strokeDasharray: `${dash} ${gap}`, strokeLinecap: "butt" });

    return { kind: "circle", circles, dots };
  }

  if (frame.type === "dotted") {
    const circumference = 2 * Math.PI * r;
    const gapPercent = canvasFrameDottedGapPercent(pattern);
    const targetSpacing = Math.max(sw + MIN_DOT_GAP_PX, sw * (gapPercent / 100));
    const { intervalCount } = fitUniformDotSpacing(circumference, targetSpacing);
    const dotRadius = sw / 2;

    for (let index = 0; index < intervalCount; index += 1) {
      const angle = -Math.PI / 2 + (2 * Math.PI * index) / intervalCount;

      dots.push({
        cx: cx + r * Math.cos(angle),
        cy: cy + r * Math.sin(angle),
        r: dotRadius,
      });
    }

    return { kind: "circle", circles, dots };
  }

  circles.push({ cx, cy, r, strokeWidth: sw });

  return { kind: "circle", circles, dots };
}

/**
 * Builds the render spec for line frame types (`solid`/`double`/`dashed`/`dotted`).
 * Returns `null` for `none`/`custom` (custom frames render via `buildStarMapCustomFrameSvg`).
 */
export function buildStarMapFrameLineSpec(
  elementWidth: number,
  elementHeight: number,
  shape: StarMapShape,
  frame: StarMapFrameConfig,
): null | StarMapFrameRenderSpec {
  const canvasType = starMapFrameTypeToCanvasFrameType(frame.type);

  if (!canvasType || elementWidth <= 0 || elementHeight <= 0) {
    return null;
  }

  if (shape === "rect") {
    // Offset anchors the frame's INNER edge (`0` = flush outside the map edge), while the
    // canvas-frame builder anchors the OUTER edge via an inward inset — convert by the frame
    // thickness. The builder also clamps negative insets to 0, so frames past the box are built
    // on an expanded box and shifted back into element-local coordinates.
    const legacyInset = -(frame.offset + starMapFrameLineThickness(frame));
    const pad = Math.max(0, -legacyInset);
    const inset = Math.max(0, legacyInset);

    return {
      kind: "rect",
      spec: buildCanvasFrameLineSpec(
        elementWidth + 2 * pad,
        elementHeight + 2 * pad,
        canvasType,
        inset,
        frame.strokeWidth,
        0,
        frame.pattern,
      ),
      ...(pad > 0 ? { translate: { x: -pad, y: -pad } } : {}),
    };
  }

  return buildCircleFrameSpec(elementWidth, elementHeight, frame);
}

/** `opacity` is 0–1, matching `canvasFrameLineSpecToSvg`. */
export function starMapFrameSpecToSvg(spec: StarMapFrameRenderSpec, color: string, opacity: number): string {
  if (spec.kind === "rect") {
    const markup = canvasFrameLineSpecToSvg(spec.spec, color, opacity);

    if (spec.translate) {
      return `<g transform="translate(${spec.translate.x} ${spec.translate.y})">${markup}</g>`;
    }

    return markup;
  }

  const dotMarkup = spec.dots
    .map((dot) => {
      return `
        <circle
          cx="${dot.cx}"
          cy="${dot.cy}"
          r="${dot.r}"
          fill="${color}"
          stroke="none"
          opacity="${opacity}"
        />
      `.trim();
    })
    .join("\n");

  const circleMarkup = spec.circles
    .map((circle) => {
      const dash = circle.strokeDasharray ? ` stroke-dasharray="${circle.strokeDasharray}"` : "";
      const linecap = circle.strokeLinecap ? ` stroke-linecap="${circle.strokeLinecap}"` : "";

      return `
        <circle
          cx="${circle.cx}"
          cy="${circle.cy}"
          r="${circle.r}"
          fill="none"
          stroke="${color}"
          stroke-width="${circle.strokeWidth}"
          opacity="${opacity}"${dash}${linecap}
        />
      `.trim();
    })
    .join("\n");

  return [dotMarkup, circleMarkup].filter(Boolean).join("\n");
}
