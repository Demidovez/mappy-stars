"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { clearGalleryPreviewBrowserCache } from "@/shared/api/gallery-preview-browser-cache";

import { buildGalleryPreviewMap, clearGalleryPreviewCache, releaseDetachedPreviewUrls } from "../gallery-preview-cache";
import { loadGalleryThumbPreviews } from "../gallery-preview-loader";

import type { UserImageSummary } from "@/shared/api/types";

type UseGalleryPreviewStateOptions = {
  hasUser: boolean;
  items: UserImageSummary[];
  open: boolean;
};

export function useGalleryPreviewState({ hasUser, items, open }: UseGalleryPreviewStateOptions) {
  const [previewById, setPreviewById] = useState<Record<string, string>>({});
  const [previewLoadingIds, setPreviewLoadingIds] = useState<Record<string, boolean>>({});
  const previewRef = useRef<Record<string, string>>({});

  const syncPreviewMap = useCallback((next: Record<string, string>) => {
    releaseDetachedPreviewUrls(previewRef.current);
    previewRef.current = next;
    setPreviewById(next);
  }, []);

  const resetPreviews = useCallback(() => {
    releaseDetachedPreviewUrls(previewRef.current);
    previewRef.current = {};
    setPreviewById({});
    setPreviewLoadingIds({});
  }, []);

  useEffect(() => {
    if (!open || items.length === 0) {
      return;
    }

    const cached = buildGalleryPreviewMap(items.map((item) => item.id));

    if (Object.keys(cached).length > 0) {
      syncPreviewMap({ ...previewRef.current, ...cached });
    }

    let cancelled = false;

    const loadPreviews = async () => {
      await loadGalleryThumbPreviews({
        items,
        existing: previewRef.current,
        isCancelled: () => cancelled,
        onItemLoaded: (imageId, url) => {
          if (cancelled) {
            return;
          }

          previewRef.current = { ...previewRef.current, [imageId]: url };
          setPreviewById((current) => ({ ...current, [imageId]: url }));
        },
        onItemLoading: (imageId, loading) => {
          setPreviewLoadingIds((current) => {
            if (!loading) {
              const updated = { ...current };

              delete updated[imageId];

              return updated;
            }

            return { ...current, [imageId]: true };
          });
        },
      });
    };

    void loadPreviews();

    return () => {
      cancelled = true;
    };
  }, [items, open, syncPreviewMap]);

  useEffect(() => {
    if (hasUser) {
      return;
    }

    clearGalleryPreviewCache();
    void clearGalleryPreviewBrowserCache();
  }, [hasUser]);

  useEffect(
    () => () => {
      releaseDetachedPreviewUrls(previewRef.current);
      previewRef.current = {};
    },
    [],
  );

  return {
    previewById,
    previewLoadingIds,
    resetPreviews,
  };
}
