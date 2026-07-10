"use client";

import { useEffect, useMemo, useState } from "react";

import { type CanvasFrameElement } from "@/entities/project";
import { buildCanvasFrameNineSliceMarkup } from "@/shared/lib/frame-nine-slice/build-nine-slice-markup";
import { loadFrameShapeSvg } from "@/shared/lib/frame-nine-slice/load-frame-shape-svg";
import {
  coerceFrameNineSliceSource,
  frameNineSliceSourceKey,
  resolveFrameNineSliceSlice,
  resolveFrameNineSliceSourceSize,
  resolveFrameNineSliceTileMode,
} from "@/shared/lib/frame-nine-slice/source";
import { tintShapeSvg } from "@/shared/lib/shape-assets/tint-shape-svg";

import { useUserImageObjectUrl } from "../hooks/useUserImageObjectUrl";

type CanvasFrameNineSlicePreviewProps = {
  element: CanvasFrameElement;
  isAuthenticated: boolean;
  posterHeight: number;
  posterWidth: number;
};

export const CanvasFrameNineSlicePreview = ({
  element,
  isAuthenticated,
  posterHeight,
  posterWidth,
}: CanvasFrameNineSlicePreviewProps) => {
  const { color, inset, opacity, strokeWidth } = element.config;
  const nineSlice = useMemo(() => coerceFrameNineSliceSource(element.config.nineSlice), [element.config.nineSlice]);
  const userImageId = nineSlice.kind === "user" ? nineSlice.userImageId : "";
  const userImageUrl = useUserImageObjectUrl(userImageId, isAuthenticated);
  const sourceKey = frameNineSliceSourceKey(nineSlice);
  const isAwaitingUserImage = nineSlice.kind === "user" && !userImageUrl;
  const [loadedSvg, setLoadedSvg] = useState<null | { sourceKey: string; svg: null | string }>(null);
  const rawSvg = !isAwaitingUserImage && loadedSvg?.sourceKey === sourceKey ? loadedSvg.svg : null;

  useEffect(() => {
    if (isAwaitingUserImage) {
      return;
    }

    let cancelled = false;

    void loadFrameShapeSvg(nineSlice, userImageUrl)
      .then((svg) => {
        if (!cancelled) {
          setLoadedSvg({ sourceKey, svg });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedSvg({ sourceKey, svg: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isAwaitingUserImage, nineSlice, sourceKey, userImageUrl]);

  const markup = useMemo(() => {
    if (!rawSvg) {
      return null;
    }

    const tinted = tintShapeSvg(rawSvg, color, opacity);

    return buildCanvasFrameNineSliceMarkup(tinted, {
      posterW: posterWidth,
      posterH: posterHeight,
      inset,
      frameThickness: strokeWidth,
      slice: resolveFrameNineSliceSlice(nineSlice),
      sourceSize: resolveFrameNineSliceSourceSize(nineSlice),
      tileMode: resolveFrameNineSliceTileMode(nineSlice),
    });
  }, [color, inset, nineSlice, opacity, posterHeight, posterWidth, rawSvg, strokeWidth]);

  if (!markup) {
    return <div aria-label={element.name} className="size-full bg-muted/20" role="img" />;
  }

  return (
    <span
      aria-label={element.name}
      className="block size-full [&_svg]:block [&_svg]:size-full"
      dangerouslySetInnerHTML={{ __html: markup }}
      role="img"
    />
  );
};
