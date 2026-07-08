"use client";

import { useCallback, useMemo, useState } from "react";

import {
  collectGalleryImageTypes,
  DEFAULT_GALLERY_LIST_SORT,
  filterGalleryImagesByQuery,
  filterGalleryImagesByTypes,
  type GalleryListSortOption,
  sortGalleryImages,
} from "@/shared/lib/gallery-list-view";

import {
  filterGalleryImagesByAllowedTypeExtensions,
  galleryRestrictsTypeExtensions,
} from "../gallery-type-restrictions";

import { GALLERY_SORT_OPTIONS } from "./types";

import type { UserImageSummary } from "@/shared/api/types";

type UseGalleryListFiltersOptions = {
  items: UserImageSummary[];
  listLoading: boolean;
  open: boolean;
  allowedTypeExtensions?: readonly string[];
};

export function useGalleryListFilters({
  allowedTypeExtensions,
  items,
  listLoading,
  open,
}: UseGalleryListFiltersOptions) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<GalleryListSortOption>(DEFAULT_GALLERY_LIST_SORT);
  const [disabledTypes, setDisabledTypes] = useState<Set<string>>(() => new Set());
  const availableTypes = useMemo(() => collectGalleryImageTypes(items), [items]);

  const defaultEnabledTypes = useMemo(() => {
    if (!open || availableTypes.length === 0) {
      return new Set<string>();
    }

    if (allowedTypeExtensions?.length) {
      return new Set(availableTypes.filter((extension) => allowedTypeExtensions.includes(extension)));
    }

    return new Set(availableTypes);
  }, [allowedTypeExtensions, availableTypes, open]);

  const enabledTypes = useMemo(() => {
    if (galleryRestrictsTypeExtensions(allowedTypeExtensions)) {
      return defaultEnabledTypes;
    }

    const enabled = new Set(defaultEnabledTypes);

    for (const extension of disabledTypes) {
      enabled.delete(extension);
    }

    return enabled;
  }, [allowedTypeExtensions, defaultEnabledTypes, disabledTypes]);

  const visibleItems = useMemo(() => {
    const filtered = filterGalleryImagesByQuery(items, searchQuery);
    const typeFiltered = filterGalleryImagesByTypes(filtered, enabledTypes);
    const restricted = filterGalleryImagesByAllowedTypeExtensions(typeFiltered, allowedTypeExtensions);

    return sortGalleryImages(restricted, sortOption);
  }, [allowedTypeExtensions, enabledTypes, items, searchQuery, sortOption]);

  const toggleTypeFilter = useCallback(
    (extension: string, enabled: boolean) => {
      if (galleryRestrictsTypeExtensions(allowedTypeExtensions)) {
        return;
      }

      setDisabledTypes((current) => {
        const next = new Set(current);

        if (enabled) {
          next.delete(extension);
        } else {
          next.add(extension);
        }

        return next;
      });
    },
    [allowedTypeExtensions],
  );

  const resetFilters = useCallback(() => {
    setSearchQuery("");
    setSortOption(DEFAULT_GALLERY_LIST_SORT);
    setDisabledTypes(new Set());
  }, []);

  const showToolbar = !listLoading && items.length > 0;

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    (!galleryRestrictsTypeExtensions(allowedTypeExtensions) &&
      availableTypes.length > 0 &&
      enabledTypes.size < availableTypes.length);

  const showNoResults = showToolbar && hasActiveFilters && visibleItems.length === 0;
  const isEmpty = !listLoading && items.length === 0;

  return {
    availableTypes,
    enabledTypes,
    isEmpty,
    resetFilters,
    searchQuery,
    setSearchQuery,
    setSortOption,
    showNoResults,
    showToolbar,
    sortOption,
    sortOptions: GALLERY_SORT_OPTIONS,
    toggleTypeFilter,
    visibleItems,
  };
}
