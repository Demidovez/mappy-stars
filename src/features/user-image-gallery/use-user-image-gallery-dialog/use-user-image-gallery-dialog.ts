"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";

import { GALLERY_CARD_LABELS, GALLERY_TOOLBAR_LABELS } from "./types";
import { useGalleryImagesQuery } from "./use-gallery-images-query";
import { useGalleryListFilters } from "./use-gallery-list-filters";
import { useGalleryPreviewState } from "./use-gallery-preview-state";
import { useGalleryRenameDelete } from "./use-gallery-rename-delete";
import { useGalleryUpload } from "./use-gallery-upload";

import type { UseUserImageGalleryDialogOptions } from "./types";

export function useUserImageGalleryDialog({
  open,
  onOpenChange,
  allowedTypeExtensions,
}: UseUserImageGalleryDialogOptions) {
  const { session } = useAuth();
  const hasUser = Boolean(session?.user);
  const subscriptionTier = session?.user.subscriptionTier;
  const hasPlusPlan = userHasPlusPlan(subscriptionTier);
  const [plusDialogOpen, setPlusDialogOpen] = useState(false);

  const { isError, items, listLoading, loadGallery } = useGalleryImagesQuery({
    enabled: open && hasUser,
  });

  const { previewById, previewLoadingIds, resetPreviews } = useGalleryPreviewState({
    hasUser,
    items,
    open,
  });

  const {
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
    sortOptions,
    toggleTypeFilter,
    visibleItems,
  } = useGalleryListFilters({
    allowedTypeExtensions,
    items,
    listLoading,
    open,
  });

  const showPlusUpgradeDialog = useCallback(() => {
    setPlusDialogOpen(true);
  }, []);

  const { fileInputRef, handleFileInputChange, handleUploadButtonClick, uploadAccept, uploading } = useGalleryUpload({
    allowedTypeExtensions,
    currentImageCount: items.length,
    hasPlusPlan,
    loadGallery,
    onPlusUpgradeRequired: showPlusUpgradeDialog,
    subscriptionTier,
  });

  const { deleteDialog, openRename, renameDialog, setDeleteTarget } = useGalleryRenameDelete({ loadGallery });

  const handleDialogOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        resetPreviews();
        resetFilters();
      }

      onOpenChange(nextOpen);
    },
    [onOpenChange, resetFilters, resetPreviews],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!hasUser) {
      onOpenChange(false);
    }
  }, [hasUser, onOpenChange, open]);

  useEffect(() => {
    if (!open || !isError) {
      return;
    }

    toast.error("Could not load gallery.");
  }, [isError, open]);

  return {
    allowedTypeExtensions,
    availableTypes,
    cardLabels: GALLERY_CARD_LABELS,
    deleteDialog,
    enabledTypes,
    fileInputRef,
    handleDialogOpenChange,
    handleFileInputChange,
    handleUploadButtonClick,
    isEmpty,
    listLoading,
    openRename,
    plusDialogOpen,
    previewById,
    previewLoadingIds,
    renameDialog,
    searchQuery,
    setDeleteTarget,
    setPlusDialogOpen,
    setSearchQuery,
    setSortOption,
    showNoResults,
    showToolbar,
    sortOption,
    sortOptions,
    toolbarLabels: GALLERY_TOOLBAR_LABELS,
    toggleTypeFilter,
    uploadAccept,
    uploading,
    visibleItems,
  };
}
