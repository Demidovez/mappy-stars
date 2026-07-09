"use client";

import { useEffect, useState } from "react";

import { frameBuiltinShapePublicPath } from "@/shared/lib/frame-nine-slice/catalog";
import { tintShapeSvg } from "@/shared/lib/shape-assets/tint-shape-svg";

type UseCanvasFrameBuiltinShapePreviewParams = {
  color: string;
  fileName: string;
  opacity: number;
};

export function useCanvasFrameBuiltinShapePreview({
  color,
  fileName,
  opacity,
}: UseCanvasFrameBuiltinShapePreviewParams) {
  const [previewMarkup, setPreviewMarkup] = useState<null | string>(null);

  useEffect(() => {
    let cancelled = false;

    void fetch(frameBuiltinShapePublicPath(fileName))
      .then((response) => response.text())
      .then((svg) => {
        if (cancelled) {
          return;
        }

        const tinted = tintShapeSvg(svg, color, opacity);

        setPreviewMarkup(
          tinted.replace(/<svg\b/i, '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid meet"'),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewMarkup(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [color, fileName, opacity]);

  return previewMarkup;
}
