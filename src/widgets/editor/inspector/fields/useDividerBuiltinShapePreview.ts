"use client";

import { useEffect, useState } from "react";

import { dividerBuiltinShapePublicPath } from "@/shared/lib/divider-shapes/catalog";
import { scaleTintedDividerShapeSvg, tintDividerShapeSvg } from "@/shared/lib/divider-shapes/tint-shape-svg";

type UseDividerBuiltinShapePreviewParams = {
  color: string;
  fileName: string;
  opacity: number;
};

export function useDividerBuiltinShapePreview({ color, fileName, opacity }: UseDividerBuiltinShapePreviewParams) {
  const [previewMarkup, setPreviewMarkup] = useState<null | string>(null);

  useEffect(() => {
    let cancelled = false;

    void fetch(dividerBuiltinShapePublicPath(fileName))
      .then((response) => response.text())
      .then((svg) => {
        if (cancelled) {
          return;
        }

        const tinted = tintDividerShapeSvg(svg, color, opacity);

        setPreviewMarkup(scaleTintedDividerShapeSvg(tinted, 1, 1, 0, 0, { useRelativeSize: true }));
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
