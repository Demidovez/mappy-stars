import { type CSSProperties, useEffect, useState } from "react";

import { fetchStarMapPreview } from "@/shared/api";
import {
  sortStarMapRingsForDraw,
  starMapRingLineDash,
  starMapRingStrokeCenterRadius,
  starMapRingSvgViewBoxString,
} from "@/shared/lib/star-map-ring-geometry";

import { STAR_MAP_PREVIEW_DEBOUNCE_MS } from "../utils/constants";
import { starMapRingCenter } from "../utils/element-geometry";

import type { StarMapRingFrame } from "@/shared/api/types";

export function computeCircleBoxPct(isCircle: boolean, w: number, h: number, minSide: number): CSSProperties | null {
  if (!isCircle || w <= 0 || h <= 0) {
    return null;
  }

  return {
    left: `${((w - minSide) / (2 * w)) * 100}%`,
    top: `${((h - minSide) / (2 * h)) * 100}%`,
    width: `${(minSide / w) * 100}%`,
    height: `${(minSide / h) * 100}%`,
  };
}

export function useStarMapPreviewSkeleton(
  isAuthenticated: boolean,
  projectId: string | undefined,
  previewKey: string,
  geometryKey: string,
): { isPreviewRefreshing: boolean; skeletonSvg: null | string } {
  const [skeletonSvg, setSkeletonSvg] = useState<null | string>(null);
  const [isPreviewRefreshing, setIsPreviewRefreshing] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !projectId) {
      if (skeletonSvg) {
        queueMicrotask(() => setSkeletonSvg(null));
      }

      queueMicrotask(() => setIsPreviewRefreshing(false));

      return;
    }

    // Blur the previous baked preview while debouncing + fetching; keep old SVG until the new one arrives.
    queueMicrotask(() => setIsPreviewRefreshing(true));

    const ac = new AbortController();

    const debounceTimer = window.setTimeout(() => {
      const loadPreview = async () => {
        try {
          const raw = await fetchStarMapPreview(projectId, previewKey, {
            signal: ac.signal,
            clientBake: true,
          });

          if (ac.signal.aborted) {
            return;
          }

          setSkeletonSvg(raw);
        } catch {
          if (!ac.signal.aborted) {
            setSkeletonSvg(null);
          }
        } finally {
          if (!ac.signal.aborted) {
            setIsPreviewRefreshing(false);
          }
        }
      };

      void loadPreview();
    }, STAR_MAP_PREVIEW_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceTimer);
      ac.abort();
    };
    // Intentionally omit previewKey from deps: refetch only when geometry changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- previewKey matches geometryKey on the same render
  }, [isAuthenticated, projectId, geometryKey]);

  return { skeletonSvg, isPreviewRefreshing };
}

export const StarMapPreviewMapContent = ({
  bakedPreview,
  fallbackSrc,
  isPreviewRefreshing,
  layoutZoom,
}: {
  bakedPreview: null | string;
  fallbackSrc: null | string;
  isPreviewRefreshing: boolean;
  layoutZoom: number;
}) => {
  if (bakedPreview) {
    return (
      <div
        className="absolute inset-0 h-full w-full transition-[filter] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[filter] [&_svg]:block [&_svg]:h-full [&_svg]:w-full"
        dangerouslySetInnerHTML={{ __html: bakedPreview }}
        style={{
          filter: isPreviewRefreshing ? `blur(${2 * layoutZoom}px)` : "none",
        }}
      />
    );
  }

  if (fallbackSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- guest star-map from authorized API URL
      <img
        alt=""
        className="absolute inset-0 block size-full"
        draggable={false}
        src={fallbackSrc}
        style={{ objectFit: "fill" }}
      />
    );
  }

  return null;
};

export const StarMapPreviewRings = ({
  isCircle,
  mapRingFrames,
  w,
  h,
  minSide,
  circleBoxPct,
}: {
  circleBoxPct: CSSProperties | null;
  h: number;
  isCircle: boolean;
  mapRingFrames: readonly StarMapRingFrame[];
  minSide: number;
  w: number;
}) => {
  const ringsSorted = sortStarMapRingsForDraw(w, h, mapRingFrames);

  if (ringsSorted.length === 0) {
    return null;
  }

  const ringViewBox = starMapRingSvgViewBoxString(isCircle ? "circle" : "rect", w, h, minSide, mapRingFrames);
  const { cx: ringCx, cy: ringCy } = starMapRingCenter(isCircle, w, h, minSide);

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute z-2"
      overflow="visible"
      preserveAspectRatio="xMidYMid meet"
      style={{
        overflow: "visible",
        ...(isCircle && circleBoxPct !== null ? circleBoxPct : { inset: 0, width: "100%", height: "100%" }),
      }}
      viewBox={ringViewBox}
    >
      {ringsSorted.map((ring) => {
        const r = starMapRingStrokeCenterRadius(w, h, ring.inset, ring.strokeWidth);
        const dash = starMapRingLineDash(ring.lineStyle, ring.strokeWidth);

        return (
          <circle
            cx={ringCx}
            cy={ringCy}
            fill="none"
            key={ring.id}
            r={Math.max(0, r)}
            stroke={ring.color}
            strokeWidth={ring.strokeWidth}
            {...dash}
          />
        );
      })}
    </svg>
  );
};
