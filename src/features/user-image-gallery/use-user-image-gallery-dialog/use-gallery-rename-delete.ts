"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";

import { deleteUserImage, renameUserImage } from "@/shared/api";
import { evictGalleryPreviewBrowserCache } from "@/shared/api/gallery-preview-browser-cache";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { API_ERROR } from "@/shared/lib/error-codes";
import { API_ERROR_MESSAGES } from "@/shared/lib/error-messages";

import { evictGalleryPreview } from "../gallery-preview-cache";

import type { GalleryDialogDeleteState, GalleryDialogRenameState } from "../user-image-gallery-dialog.types";
import type { UserImageSummary } from "@/shared/api/types";

type UseGalleryRenameDeleteOptions = {
  loadGallery: () => Promise<void>;
};

export function useGalleryRenameDelete({ loadGallery }: UseGalleryRenameDeleteOptions) {
  const [renameTarget, setRenameTarget] = useState<null | UserImageSummary>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<null | UserImageSummary>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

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
    deleteDialog,
    openRename,
    renameDialog,
    setDeleteTarget,
  };
}
