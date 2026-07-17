"use client";

import { type CSSProperties } from "react";

import { buildStarMapFrameLineSpec, starMapFrameOutset } from "@/shared/lib/star-map-frame/build-star-map-frame-spec";
import { resolveRenderableStarMapCustomFrame } from "@/shared/lib/star-map-frame/catalog";

import { StarMapCustomFramePreview } from "./StarMapCustomFramePreview";

import type { StarMapShape } from "@/shared/lib/star-map-config";
import type { StarMapFrameConfig } from "@/shared/lib/star-map-frame/frame-config";

type StarMapFramePreviewProps = {
  elementHeight: number;
  elementWidth: number;
  frame: StarMapFrameConfig | undefined;
  maskStyle: CSSProperties;
  shape: StarMapShape;
};

const OVERLAY_CLASS = "pointer-events-none absolute";

/**
 * Overlay geometry expanded by the frame outset so outward (negative-offset) frames are not
 * clipped at the element box. `maskStyle` from StarMapPreview is computed for the same
 * expanded bounds. Percentages keep the overlay in sync with the CSS-scaled element box.
 */
export function starMapFrameOverlayGeometry(
  elementWidth: number,
  elementHeight: number,
  outset: number,
  maskStyle: CSSProperties,
): { style: CSSProperties; viewBox: string } {
  return {
    style: {
      ...maskStyle,
      left: `${(-outset / elementWidth) * 100}%`,
      top: `${(-outset / elementHeight) * 100}%`,
      width: `${(1 + (2 * outset) / elementWidth) * 100}%`,
      height: `${(1 + (2 * outset) / elementHeight) * 100}%`,
    },
    viewBox: `${-outset} ${-outset} ${elementWidth + 2 * outset} ${elementHeight + 2 * outset}`,
  };
}

/**
 * Frame drawn on top of the star map's edge, mounted as a sibling of the map container inside
 * the element box (so element rotation applies to both). Purely decorative: never intercepts
 * pointer events — the star map is selected via its element box.
 */
export const StarMapFramePreview = ({
  elementHeight,
  elementWidth,
  frame,
  maskStyle,
  shape,
}: StarMapFramePreviewProps) => {
  if (!frame || frame.type === "none" || elementWidth <= 0 || elementHeight <= 0) {
    return null;
  }

  const outset = starMapFrameOutset(frame, elementWidth, elementHeight);
  const overlay = starMapFrameOverlayGeometry(elementWidth, elementHeight, outset, maskStyle);

  if (frame.type === "custom") {
    const customFrame = resolveRenderableStarMapCustomFrame(frame, shape);

    if (!customFrame) {
      // Incompatible or unknown custom frame: keep the selection, render nothing (the
      // inspector shows the incompatibility warning).
      return null;
    }

    return (
      <StarMapCustomFramePreview
        customFrame={customFrame}
        elementHeight={elementHeight}
        elementWidth={elementWidth}
        frame={frame}
        overlayClassName={OVERLAY_CLASS}
        overlayStyle={overlay.style}
        overlayViewBox={overlay.viewBox}
        shape={shape}
      />
    );
  }

  const spec = buildStarMapFrameLineSpec(elementWidth, elementHeight, shape, frame);

  if (!spec) {
    return null;
  }

  const color = frame.color;
  const opacityValue = Math.min(1, Math.max(0, frame.opacity / 100));

  if (spec.kind === "circle") {
    return (
      <svg
        aria-hidden
        className={OVERLAY_CLASS}
        preserveAspectRatio="none"
        style={overlay.style}
        viewBox={overlay.viewBox}
      >
        {spec.dots.map((dot) => (
          <circle
            cx={dot.cx}
            cy={dot.cy}
            fill={color}
            key={`${dot.cx}-${dot.cy}-${dot.r}`}
            opacity={opacityValue}
            r={dot.r}
            stroke="none"
          />
        ))}
        {spec.circles.map((circle) => (
          <circle
            cx={circle.cx}
            cy={circle.cy}
            fill="none"
            key={`${circle.r}-${circle.strokeWidth}`}
            opacity={opacityValue}
            r={circle.r}
            stroke={color}
            strokeDasharray={circle.strokeDasharray}
            strokeLinecap={circle.strokeLinecap}
            strokeWidth={circle.strokeWidth}
          />
        ))}
      </svg>
    );
  }

  const rectSpec = spec.spec;
  const translate = spec.translate ? `translate(${spec.translate.x} ${spec.translate.y})` : undefined;

  return (
    <svg
      aria-hidden
      className={OVERLAY_CLASS}
      preserveAspectRatio="none"
      style={overlay.style}
      viewBox={overlay.viewBox}
    >
      <g transform={translate}>
        {(rectSpec.dots ?? []).map((dot) => (
          <circle
            cx={dot.cx}
            cy={dot.cy}
            fill={color}
            key={`${dot.cx}-${dot.cy}-${dot.r}`}
            opacity={opacityValue}
            r={dot.r}
            stroke="none"
          />
        ))}
        {(rectSpec.fills ?? []).map((fill) => (
          <path d={fill.d} fill={color} key={fill.d} opacity={opacityValue} stroke="none" />
        ))}
        {(rectSpec.paths ?? []).map((path) => (
          <path
            d={path.d}
            fill="none"
            key={path.d}
            opacity={opacityValue}
            stroke={color}
            strokeDasharray={path.strokeDasharray}
            strokeLinecap={path.strokeLinecap}
            strokeWidth={path.strokeWidth}
          />
        ))}
        {rectSpec.rects.map((rect) => (
          <rect
            fill="none"
            height={rect.height}
            key={`${rect.x}-${rect.y}-${rect.width}-${rect.height}-${rect.strokeWidth}`}
            opacity={opacityValue}
            rx={rect.rx}
            ry={rect.ry}
            stroke={color}
            strokeDasharray={rect.strokeDasharray}
            strokeLinecap={rect.strokeLinecap}
            strokeWidth={rect.strokeWidth}
            width={rect.width}
            x={rect.x}
            y={rect.y}
          />
        ))}
      </g>
    </svg>
  );
};
