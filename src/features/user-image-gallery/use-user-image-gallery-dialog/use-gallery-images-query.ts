"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { listUserImages } from "@/shared/api";
import { syncGalleryPreviewBrowserCache } from "@/shared/api/gallery-preview-browser-cache";
import { queryKeys } from "@/shared/lib/query-keys";

import { syncGalleryPreviewCache } from "../gallery-preview-cache";

import { EMPTY_GALLERY_ITEMS } from "./types";

type UseGalleryImagesQueryOptions = {
  enabled: boolean;
};

export function useGalleryImagesQuery({ enabled }: UseGalleryImagesQueryOptions) {
  const queryClient = useQueryClient();

  const imagesQuery = useQuery({
    enabled,
    queryFn: async ({ signal }) => {
      const list = await listUserImages(signal);

      syncGalleryPreviewCache(list.map((item) => item.id));
      void syncGalleryPreviewBrowserCache(list.map((item) => item.id));

      return list;
    },
    queryKey: queryKeys.userImages,
  });

  const items = imagesQuery.data ?? EMPTY_GALLERY_ITEMS;
  const listLoading = imagesQuery.isFetching && items.length === 0;

  const loadGallery = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.userImages });
  }, [queryClient]);

  return {
    isError: imagesQuery.isError,
    items,
    listLoading,
    loadGallery,
  };
}
