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
  collectGalleryImageTypes,
  DEFAULT_GALLERY_LIST_SORT,
  filterGalleryImagesByQuery,
  filterGalleryImagesByTypes,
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
import {
  filterGalleryImagesByAllowedTypeExtensions,
  filterGalleryUploadFilesByAllowedTypeExtensions,
  galleryRestrictsTypeExtensions,
  galleryUploadAcceptForAllowedTypeExtensions,
} from "./gallery-type-restrictions";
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
  allowedTypeExtensions?: readonly string[];
  onOpenChange: (open: boolean) => void;
};

export function useUserImageGalleryDialog({
  open,
  onOpenChange,
  allowedTypeExtensions,
}: UseUserImageGalleryDialogOptions) {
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
  const [disabledTypes, setDisabledTypes] = useState<Set<string>>(() => new Set());
  const subscriptionTier = session?.user.subscriptionTier;
  const hasPlusPlan = userHasPlusPlan(subscriptionTier);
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
        setDisabledTypes(new Set());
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

      const { accepted, rejectedCount } = await filterGalleryUploadFilesByAllowedTypeExtensions(
        Array.from(files),
        allowedTypeExtensions,
      );

      if (rejectedCount > 0) {
        toast.error(
          allowedTypeExtensions?.length === 1 && allowedTypeExtensions[0] === "svg"
            ? t("imageGallerySvgOnlyUpload")
            : t("imageGalleryUploadTypeRejected"),
        );
      }

      if (!accepted.length) {
        clearFileInput();

        return;
      }

      const plan = planGalleryUpload({
        files: accepted,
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
      allowedTypeExtensions,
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
      selectLabel: t("imageGallerySelect"),
    }),
    [t],
  );

  const showToolbar = !listLoading && items.length > 0;

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    (!galleryRestrictsTypeExtensions(allowedTypeExtensions) &&
      availableTypes.length > 0 &&
      enabledTypes.size < availableTypes.length);

  const showNoResults = showToolbar && hasActiveFilters && visibleItems.length === 0;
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
    allowedTypeExtensions,
    availableTypes,
    cardLabels,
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
    toolbarLabels: {
      noResultsLabel: t("imageGalleryFilterNoResults"),
      searchPlaceholder: t("imageGallerySearchPlaceholder"),
      sortLabel: t("imageGallerySortLabel"),
      typeFilterAriaLabel: t("imageGalleryTypeFilterAriaLabel"),
    },
    toggleTypeFilter,
    uploadAccept: galleryUploadAcceptForAllowedTypeExtensions(allowedTypeExtensions),
    uploading,
    visibleItems,
  };
}
