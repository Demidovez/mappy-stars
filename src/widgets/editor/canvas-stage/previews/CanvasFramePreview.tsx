import { type PointerEvent as ReactPointerEvent, useCallback } from "react";

import { type CanvasFrameElement } from "@/entities/project";
import {
  buildCanvasFrameLineSpec,
  coerceCanvasFramePattern,
  coerceCanvasFrameType,
  isCanvasFrameNineSliceType,
} from "@/shared/lib/canvas-frame-type";

import { CanvasFrameNineSlicePreview } from "./CanvasFrameNineSlicePreview";

export const CanvasFramePreview = ({
  element,
  posterWidth,
  posterHeight,
  isAuthenticated,
  onStrokePointerDown,
}: {
  element: CanvasFrameElement;
  isAuthenticated: boolean;
  posterHeight: number;
  posterWidth: number;
  onStrokePointerDown?: (event: ReactPointerEvent<SVGRectElement>) => void;
}) => {
  const frameType = coerceCanvasFrameType(element.config.type);

  const handleStrokePointerDown = useCallback(
    (event: ReactPointerEvent<SVGRectElement>) => {
      onStrokePointerDown?.(event);
    },
    [onStrokePointerDown],
  );

  if (isCanvasFrameNineSliceType(frameType)) {
    return (
      <CanvasFrameNineSlicePreview
        element={element}
        isAuthenticated={isAuthenticated}
        posterHeight={posterHeight}
        posterWidth={posterWidth}
      />
    );
  }

  const { color, strokeWidth, inset, borderRadius, opacity } = element.config;
  const opacityValue = Math.min(1, Math.max(0, opacity / 100));

  const spec = buildCanvasFrameLineSpec(
    posterWidth,
    posterHeight,
    frameType,
    inset,
    strokeWidth,
    borderRadius,
    coerceCanvasFramePattern(element.config.pattern),
  );

  return (
    <svg
      className="block h-full w-full"
      preserveAspectRatio="none"
      style={{ pointerEvents: "none" }}
      viewBox={`0 0 ${posterWidth} ${posterHeight}`}
    >
      {spec.rects.map((rect) => (
        <rect
          fill="none"
          height={rect.height}
          key={`${rect.x}-${rect.y}-${rect.width}-${rect.height}-${rect.strokeWidth}`}
          onPointerDown={handleStrokePointerDown}
          rx={rect.rx}
          ry={rect.ry}
          stroke={color}
          strokeDasharray={rect.strokeDasharray}
          strokeLinecap={rect.strokeLinecap}
          strokeWidth={rect.strokeWidth}
          style={{ cursor: "default", opacity: opacityValue, pointerEvents: "stroke" }}
          width={rect.width}
          x={rect.x}
          y={rect.y}
        />
      ))}
    </svg>
  );
};
