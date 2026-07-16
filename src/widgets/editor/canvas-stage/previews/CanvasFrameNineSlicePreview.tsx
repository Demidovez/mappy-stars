"use client";

import { useEffect, useMemo, useState } from "react";

import { type CanvasFrameElement } from "@/entities/project";
import { buildFrameShapeSvg } from "@/shared/lib/frame-shape/build-frame-shape-svg";
import { findFrameShape, FRAME_SHAPES } from "@/shared/lib/frame-shape/catalog";
import { loadFrameShapeSvg } from "@/shared/lib/frame-shape/load-frame-shape-svg";
import { coerceFrameShapeSource } from "@/shared/lib/frame-shape/source";

type CanvasFrameNineSlicePreviewProps = {
  element: CanvasFrameElement;
  posterHeight: number;
  posterWidth: number;
};

export const CanvasFrameNineSlicePreview = ({
  element,
  posterHeight,
  posterWidth,
}: CanvasFrameNineSlicePreviewProps) => {
  const { color, inset, opacity } = element.config;
  const source = useMemo(() => coerceFrameShapeSource(element.config.nineSlice), [element.config.nineSlice]);
  const shape = findFrameShape(source.builtinId) ?? FRAME_SHAPES[0];
  const fileName = shape?.fileName ?? null;
  const [loadedSvg, setLoadedSvg] = useState<null | { fileName: string; svg: null | string }>(null);
  const rawSvg = loadedSvg?.fileName === fileName ? loadedSvg.svg : null;

  useEffect(() => {
    if (!fileName) {
      return;
    }

    let cancelled = false;

    void loadFrameShapeSvg(fileName)
      .then((svg) => {
        if (!cancelled) {
          setLoadedSvg({ fileName, svg });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedSvg({ fileName, svg: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fileName]);

  const slice = shape?.slice ?? null;

  // Wrapper object memoized alongside the markup: React 19 rewrites innerHTML whenever the
  // `{__html}` object identity changes (even for an identical string), which would re-parse
  // the whole 9-slice frame on every unrelated editor state update.
  const html = useMemo(() => {
    if (!rawSvg || !slice) {
      return null;
    }

    return {
      __html: buildFrameShapeSvg({
        rawSvg,
        slice,
        posterWidth,
        posterHeight,
        inset,
        color,
        opacityPercent: opacity,
      }),
    };
  }, [color, inset, opacity, slice, posterHeight, posterWidth, rawSvg]);

  if (!html) {
    return <div aria-label={element.name} className="size-full bg-muted/20" role="img" />;
  }

  return (
    <span
      aria-label={element.name}
      className="block size-full [&_svg]:block [&_svg]:size-full"
      dangerouslySetInnerHTML={html}
      role="img"
    />
  );
};
