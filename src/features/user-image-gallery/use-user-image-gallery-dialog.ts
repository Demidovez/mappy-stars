"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { deleteUserImage, listUserImages, renameUserImage, uploadUserImage } from "@/shared/api";
import {
  clearGalleryPreviewBrowserCache,
  evictGalleryPreviewBrowserCache,
  syncGalleryPreviewBrowserCache,
} from "@/shared/api/gallery-preview-browser-cache";
import { ApiRequestError } from "@/shared/api/http-error";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import {
  DEFAULT_GALLERY_LIST_SORT,
  filterGalleryImagesByQuery,
  type GalleryListSortOption,
  sortGalleryImages,
} from "@/shared/lib/gallery-list-view";
import { useLocale } from "@/shared/lib/i18n";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { isFreePlanUpgradeError } from "./gallery-dialog-utils";
import {
  buildGalleryPreviewMap,
  clearGalleryPreviewCache,
  evictGalleryPreview,
  releaseDetachedPreviewUrls,
  syncGalleryPreviewCache,
} from "./gallery-preview-cache";
import { loadGalleryThumbPreviews } from "./gallery-preview-loader";
import { notifyGalleryUploadPlan } from "./gallery-upload-handlers";
import { planGalleryUpload } from "./gallery-upload-plan";

import type {
  GalleryCardLabels,
  GalleryDialogDeleteState,
  GalleryDialogRenameState,
} from "./user-image-gallery-dialog.types";
import type { UserImageSummary } from "@/shared/api/types";

type UseUserImageGalleryDialogOptions = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function useUserImageGalleryDialog({ open, onOpenChange }: UseUserImageGalleryDialogOptions) {
  const { locale, t } = useLocale();
  const { session } = useAuth();
  const [items, setItems] = useState<UserImageSummary[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewById, setPreviewById] = useState<Record<string, string>>({});
  const [previewLoadingIds, setPreviewLoadingIds] = useState<Record<string, boolean>>({});
  const previewRef = useRef<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [renameTarget, setRenameTarget] = useState<null | UserImageSummary>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<null | UserImageSummary>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [plusDialogOpen, setPlusDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<GalleryListSortOption>(DEFAULT_GALLERY_LIST_SORT);
  const subscriptionTier = session?.user.subscriptionTier;
  const hasPlusPlan = userHasPlusPlan(subscriptionTier);

  const sortOptions = useMemo(
    () => [
      { value: "created-desc" as const, label: t("imageGallerySortNewest") },
      { value: "created-asc" as const, label: t("imageGallerySortOldest") },
      { value: "name-asc" as const, label: t("imageGallerySortNameAsc") },
      { value: "name-desc" as const, label: t("imageGallerySortNameDesc") },
      { value: "size-desc" as const, label: t("imageGallerySortSizeDesc") },
      { value: "size-asc" as const, label: t("imageGallerySortSizeAsc") },
    ],
    [t],
  );

  const visibleItems = useMemo(() => {
    const filtered = filterGalleryImagesByQuery(items, searchQuery);

    return sortGalleryImages(filtered, sortOption);
  }, [items, searchQuery, sortOption]);

  const syncPreviewMap = useCallback((next: Record<string, string>) => {
    releaseDetachedPreviewUrls(previewRef.current);
    previewRef.current = next;
    setPreviewById(next);
  }, []);

  const handleDialogOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        releaseDetachedPreviewUrls(previewRef.current);
        previewRef.current = {};
        setPreviewById({});
        setPreviewLoadingIds({});
        setSearchQuery("");
        setSortOption(DEFAULT_GALLERY_LIST_SORT);
      }

      onOpenChange(nextOpen);
    },
    [onOpenChange],
  );

  const loadGallery = useCallback(async () => {
    setListLoading(true);

    try {
      const list = await listUserImages();

      syncGalleryPreviewCache(list.map((item) => item.id));
      void syncGalleryPreviewBrowserCache(list.map((item) => item.id));
      setItems(list);
    } catch {
      toast.error(t("imageGalleryLoadError"));
      setItems([]);
    } finally {
      setListLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!session?.user) {
      onOpenChange(false);

      return;
    }

    queueMicrotask(() => {
      void loadGallery();
    });
  }, [open, session?.user, loadGallery, onOpenChange]);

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
      const next = await loadGalleryThumbPreviews({
        items,
        existing: previewRef.current,
        isCancelled: () => cancelled,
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

      if (!cancelled) {
        syncPreviewMap(next);
      }
    };

    void loadPreviews();

    return () => {
      cancelled = true;
    };
  }, [open, items, syncPreviewMap]);

  useEffect(() => {
    if (session?.user) {
      return;
    }

    clearGalleryPreviewCache();
    void clearGalleryPreviewBrowserCache();
  }, [session?.user]);

  useEffect(
    () => () => {
      releaseDetachedPreviewUrls(previewRef.current);
      previewRef.current = {};
    },
    [],
  );

  const showPlusUpgradeDialog = useCallback(() => {
    setPlusDialogOpen(true);
  }, []);

  const resolveUploadError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiRequestError) {
        const code = err.code;

        if (!hasPlusPlan && isFreePlanUpgradeError(code)) {
          showPlusUpgradeDialog();

          return;
        }
      }

      toast.error(resolveApiErrorMessage(err, { locale, t }, API_ERROR.IMAGE_UPLOAD_FAILED));
    },
    [hasPlusPlan, locale, showPlusUpgradeDialog, t],
  );

  const clearFileInput = useCallback(() => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const handleUploadPick = useCallback(
    async (files: FileList | null) => {
      if (!files?.length) {
        return;
      }

      const plan = planGalleryUpload({
        files: Array.from(files),
        currentCount: items.length,
        hasPlusPlan,
        subscriptionTier,
      });

      if (plan.showPlusUpgrade) {
        showPlusUpgradeDialog();
        clearFileInput();

        return;
      }

      const shouldStop = notifyGalleryUploadPlan(plan, { locale, t });

      if (shouldStop) {
        clearFileInput();

        return;
      }

      setUploading(true);

      try {
        for (const file of plan.toUpload) {
          await uploadUserImage(file);
        }

        trackUmamiEvent("gallery_upload", { count: plan.toUpload.length });
        await loadGallery();
      } catch (err) {
        resolveUploadError(err);
      } finally {
        setUploading(false);
        clearFileInput();
      }
    },
    [
      clearFileInput,
      hasPlusPlan,
      items.length,
      loadGallery,
      locale,
      resolveUploadError,
      showPlusUpgradeDialog,
      subscriptionTier,
      t,
    ],
  );

  const openRename = useCallback((img: UserImageSummary) => {
    setRenameTarget(img);
    setRenameValue(img.displayName);
  }, []);

  const submitRename = useCallback(async () => {
    if (!renameTarget) {
      return;
    }

    const name = renameValue.trim();

    if (!name) {
      return;
    }

    setRenameSaving(true);

    try {
      await renameUserImage(renameTarget.id, name);
      setRenameTarget(null);
      await loadGallery();
    } catch (err) {
      toast.error(resolveApiErrorMessage(err, { locale, t }, API_ERROR.IMAGE_DISPLAY_NAME_INVALID));
    } finally {
      setRenameSaving(false);
    }
  }, [loadGallery, locale, renameTarget, renameValue, t]);

  const submitDelete = useCallback(async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleteLoading(true);

    try {
      await deleteUserImage(deleteTarget.id);
      evictGalleryPreview(deleteTarget.id);
      void evictGalleryPreviewBrowserCache(deleteTarget.id);
      setDeleteTarget(null);
      await loadGallery();
    } catch {
      toast.error(t("imageGalleryDeleteError"));
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteTarget, loadGallery, t]);

  const handleFileInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      void handleUploadPick(event.target.files);
    },
    [handleUploadPick],
  );

  const handleUploadButtonClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const cardLabels = useMemo<GalleryCardLabels>(
    () => ({
      menuAriaLabel: t("imageGalleryItemMenuAriaLabel"),
      renameLabel: t("imageGalleryRename"),
      deleteLabel: t("imageGalleryDelete"),
      downloadLabel: t("imageGalleryDownload"),
    }),
    [t],
  );

  const showToolbar = !listLoading && items.length > 0;
  const showNoResults = showToolbar && searchQuery.trim().length > 0 && visibleItems.length === 0;
  const isEmpty = !listLoading && items.length === 0;

  const renameDialog: GalleryDialogRenameState = {
    open: Boolean(renameTarget),
    target: renameTarget,
    value: renameValue,
    saving: renameSaving,
    onOpenChange: (nextOpen) => {
      if (!nextOpen) {
        setRenameTarget(null);
      }
    },
    onInputChange: (event) => {
      setRenameValue(event.target.value);
    },
    onCancel: () => {
      setRenameTarget(null);
    },
    onSave: () => {
      void submitRename();
    },
  };

  const deleteDialog: GalleryDialogDeleteState = {
    open: Boolean(deleteTarget),
    loading: deleteLoading,
    onOpenChange: (nextOpen) => {
      if (!nextOpen) {
        setDeleteTarget(null);
      }
    },
    onCancel: () => {
      setDeleteTarget(null);
    },
    onConfirm: () => {
      void submitDelete();
    },
  };

  return {
    cardLabels,
    deleteDialog,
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
    toolbarLabels: {
      noResultsLabel: t("imageGallerySearchNoResults"),
      searchPlaceholder: t("imageGallerySearchPlaceholder"),
      sortLabel: t("imageGallerySortLabel"),
    },
    uploading,
    visibleItems,
  };
}
