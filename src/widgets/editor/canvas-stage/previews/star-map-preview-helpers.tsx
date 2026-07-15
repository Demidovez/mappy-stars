import { type CSSProperties, useEffect, useState } from "react";

import { fetchStarMapPreview } from "@/shared/api";

import { STAR_MAP_PREVIEW_DEBOUNCE_MS } from "../utils/constants";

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
  guestToken: null | string = null,
): { isPreviewRefreshing: boolean; skeletonSvg: null | string } {
  const [skeletonSvg, setSkeletonSvg] = useState<null | string>(null);
  const [isPreviewRefreshing, setIsPreviewRefreshing] = useState(false);

  useEffect(() => {
    const canFetchPreview = Boolean(projectId) && (isAuthenticated || guestToken);

    if (!canFetchPreview) {
      if (skeletonSvg) {
        queueMicrotask(() => setSkeletonSvg(null));
      }

      queueMicrotask(() => setIsPreviewRefreshing(false));

      return;
    }

    const resolvedProjectId = projectId;

    if (!resolvedProjectId) {
      return;
    }

    // Blur the previous baked preview while debouncing + fetching; keep old SVG until the new one arrives.
    queueMicrotask(() => setIsPreviewRefreshing(true));

    const ac = new AbortController();

    const debounceTimer = window.setTimeout(() => {
      const loadPreview = async () => {
        try {
          const raw = await fetchStarMapPreview(resolvedProjectId, previewKey, {
            signal: ac.signal,
            clientBake: true,
            guestToken: isAuthenticated ? null : guestToken,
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
  }, [guestToken, isAuthenticated, projectId, geometryKey]);

  return { skeletonSvg, isPreviewRefreshing };
}

export const StarMapPreviewMapContent = ({
  bakedPreview,
  isPreviewRefreshing,
  layoutZoom,
}: {
  bakedPreview: null | string;
  isPreviewRefreshing: boolean;
  layoutZoom: number;
}) => {
  if (!bakedPreview) {
    return null;
  }

  return (
    <div
      className="absolute inset-0 h-full w-full transition-[filter] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[filter] [&_svg]:block [&_svg]:h-full [&_svg]:w-full"
      dangerouslySetInnerHTML={{ __html: bakedPreview }}
      style={{
        filter: isPreviewRefreshing ? `blur(${2 * layoutZoom}px)` : "none",
      }}
    />
  );
};
