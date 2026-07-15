import { useEffect, useState } from "react";

import { fetchStarMapPreview } from "@/shared/api";

import { STAR_MAP_PREVIEW_DEBOUNCE_MS } from "../utils/constants";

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
