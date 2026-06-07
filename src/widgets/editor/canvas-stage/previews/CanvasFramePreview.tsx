import { type PointerEvent as ReactPointerEvent, useCallback } from "react";

import { type CanvasFrameElement } from "@/entities/project";

export const CanvasFramePreview = ({
  element,
  posterWidth,
  posterHeight,
  onStrokePointerDown,
}: {
  element: CanvasFrameElement;
  posterHeight: number;
  posterWidth: number;
  onStrokePointerDown?: (event: ReactPointerEvent<SVGRectElement>) => void;
}) => {
  const pw = posterWidth;
  const ph = posterHeight;
  const { color, strokeWidth, inset, borderRadius } = element.config;
  const sw = strokeWidth;
  const maxInset = Math.max(0, Math.min(pw, ph) / 2 - sw / 2);
  const ins = Math.min(Math.max(0, inset), maxInset);
  const innerW = Math.max(0, pw - 2 * ins - sw);
  const innerH = Math.max(0, ph - 2 * ins - sw);
  const maxR = Math.max(0, Math.min(innerW, innerH) / 2);
  const rx = Math.min(Math.max(0, borderRadius), maxR);
  const x = ins + sw / 2;
  const y = ins + sw / 2;

  const handleStrokePointerDown = useCallback(
    (event: ReactPointerEvent<SVGRectElement>) => {
      onStrokePointerDown?.(event);
    },
    [onStrokePointerDown],
  );

  return (
    <svg
      className="block h-full w-full"
      preserveAspectRatio="none"
      style={{ pointerEvents: "none" }}
      viewBox={`0 0 ${pw} ${ph}`}
    >
      <rect
        fill="none"
        height={innerH}
        onPointerDown={handleStrokePointerDown}
        rx={rx}
        ry={rx}
        stroke={color}
        strokeWidth={sw}
        style={{ pointerEvents: "stroke", cursor: "default" }}
        width={innerW}
        x={x}
        y={y}
      />
    </svg>
  );
};
