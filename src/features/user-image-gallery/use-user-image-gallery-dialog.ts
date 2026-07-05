"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import { API_ERROR } from "@/shared/lib/error-codes";
import { API_ERROR_MESSAGES } from "@/shared/lib/error-messages";
import {
  collectGalleryImageTypes,
  DEFAULT_GALLERY_LIST_SORT,
  filterGalleryImagesByQuery,
  filterGalleryImagesByTypes,
  type GalleryListSortOption,
  sortGalleryImages,
} from "@/shared/lib/gallery-list-view";
import { queryKeys } from "@/shared/lib/query-keys";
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

const EMPTY_GALLERY_ITEMS: UserImageSummary[] = [];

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
  const { session } = useAuth();
  const queryClient = useQueryClient();

  const imagesQuery = useQuery({
    enabled: open && Boolean(session?.user),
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
      { value: "created-desc" as const, label: "Newest first" },
      { value: "created-asc" as const, label: "Oldest first" },
      { value: "name-asc" as const, label: "Name A–Z" },
      { value: "name-desc" as const, label: "Name Z–A" },
      { value: "size-desc" as const, label: "Largest first" },
      { value: "size-asc" as const, label: "Smallest first" },
    ],
    [],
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
    await queryClient.invalidateQueries({ queryKey: queryKeys.userImages });
  }, [queryClient]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!session?.user) {
      onOpenChange(false);
    }
  }, [onOpenChange, open, session?.user]);

  useEffect(() => {
    if (!open || !imagesQuery.isError) {
      return;
    }

    toast.error("Could not load gallery.");
  }, [imagesQuery.isError, open]);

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

      toast.error(resolveApiErrorMessage(err, API_ERROR_MESSAGES[API_ERROR.IMAGE_UPLOAD_FAILED]));
    },
    [hasPlusPlan, showPlusUpgradeDialog],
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
            ? "Only SVG files can be uploaded here."
            : "Some files were skipped because their type is not allowed.",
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

      const shouldStop = notifyGalleryUploadPlan(plan);

      if (shouldStop) {
        clearFileInput();

        return;
      }

      setUploading(true);

      let uploadedCount = 0;

      try {
        for (const file of plan.toUpload) {
          await uploadUserImage(file);
          uploadedCount += 1;
        }
      } catch (err) {
        resolveUploadError(err);
      } finally {
        // Refresh whenever at least one file landed — a mid-batch failure still uploaded
        // the earlier files server-side, so the list must reflect them (otherwise they
        // look lost until the dialog is reopened). Track the count that actually uploaded.
        if (uploadedCount > 0) {
          trackUmamiEvent("gallery_upload", { count: uploadedCount });
          await loadGallery();
        }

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
      resolveUploadError,
      showPlusUpgradeDialog,
      subscriptionTier,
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
      toast.error(resolveApiErrorMessage(err, API_ERROR_MESSAGES[API_ERROR.IMAGE_DISPLAY_NAME_INVALID]));
    } finally {
      setRenameSaving(false);
    }
  }, [loadGallery, renameTarget, renameValue]);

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
      toast.error("Delete failed.");
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteTarget, loadGallery]);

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
      menuAriaLabel: "Open menu",
      renameLabel: "Rename",
      deleteLabel: "Delete",
      downloadLabel: "Download",
      selectLabel: "Select",
    }),
    [],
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
    imageName: deleteTarget?.displayName,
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
      noResultsLabel: "No images match your filters.",
      searchPlaceholder: "Search images",
      sortLabel: "Sort images",
      typeFilterAriaLabel: "Filter by file type",
    },
    toggleTypeFilter,
    uploadAccept: galleryUploadAcceptForAllowedTypeExtensions(allowedTypeExtensions),
    uploading,
    visibleItems,
  };
}
