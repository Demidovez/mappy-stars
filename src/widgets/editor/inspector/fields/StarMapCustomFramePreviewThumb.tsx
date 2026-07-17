"use client";

import { useEffect, useMemo, useState } from "react";

import { tintShapeSvg } from "@/shared/lib/shape-assets/tint-shape-svg";
import { loadStarMapFrameSvg } from "@/shared/lib/star-map-frame/load-star-map-frame-svg";
import { cn } from "@/shared/lib/utils";

const FRAME_PREVIEW_COLOR = "#000000";

type StarMapCustomFramePreviewThumbProps = {
  fileName: string;
  className?: string;
  fallbackLabel?: string;
};

/**
 * Star-map frame assets are full ring artworks, so unlike the canvas-frame picker (which builds
 * a live 9-slice strip) the raw normalized SVG is tinted and shown as-is.
 */
export const StarMapCustomFramePreviewThumb = ({
  className,
  fallbackLabel,
  fileName,
}: StarMapCustomFramePreviewThumbProps) => {
  const [loadedSvg, setLoadedSvg] = useState<null | { fileName: string; svg: null | string }>(null);
  const rawSvg = loadedSvg?.fileName === fileName ? loadedSvg.svg : null;

  useEffect(() => {
    let cancelled = false;

    void loadStarMapFrameSvg(fileName)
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

  // Wrapper object memoized alongside the markup: React 19 rewrites innerHTML whenever the
  // `{__html}` object identity changes, even for an identical string.
  const previewHtml = useMemo(() => {
    if (!rawSvg) {
      return null;
    }

    try {
      return { __html: tintShapeSvg(rawSvg, FRAME_PREVIEW_COLOR, 100) };
    } catch {
      return null;
    }
  }, [rawSvg]);

  return (
    <span className={cn("block size-[45px] shrink-0 overflow-hidden bg-muted/20", className)}>
      {previewHtml ? (
        <span
          aria-hidden
          className="flex size-full items-center justify-center dark:[&_svg]:invert [&_svg]:block [&_svg]:h-[90%] [&_svg]:w-auto"
          dangerouslySetInnerHTML={previewHtml}
        />
      ) : (
        <span className="flex size-full items-center justify-center px-1 text-[10px] leading-tight text-muted-foreground">
          {fallbackLabel}
        </span>
      )}
    </span>
  );
};
