"use client";

import { Loader2Icon, UploadIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { deleteUserImage, fetchUserImageBlob, listUserImages, renameUserImage, uploadUserImage } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, ScrollArea } from "@/shared/ui";

import { GalleryDeleteDialog } from "./GalleryDeleteDialog";
import { GalleryImageCard } from "./GalleryImageCard";
import { GalleryRenameDialog } from "./GalleryRenameDialog";
import { revokePreviewMap, USER_IMAGE_MAX_BYTES } from "./image-helpers";

import type { UserImageSummary } from "@/shared/api/types";

type UserImageGalleryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, a left-click on an image picks it and closes the dialog (e.g. editor layer). */
  onSelectImage?: (imageId: string) => void;
};

export const UserImageGalleryDialog = ({ open, onOpenChange, onSelectImage }: UserImageGalleryDialogProps) => {
  const { t } = useLocale();
  const { session } = useAuth();
  const [items, setItems] = useState<UserImageSummary[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewById, setPreviewById] = useState<Record<string, string>>({});
  const previewRef = useRef<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [renameTarget, setRenameTarget] = useState<null | UserImageSummary>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<null | UserImageSummary>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const replacePreviewMap = useCallback((next: Record<string, string>) => {
    revokePreviewMap(previewRef.current);
    previewRef.current = next;
    setPreviewById(next);
  }, []);

  const handleDialogOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        replacePreviewMap({});
      }

      onOpenChange(nextOpen);
    },
    [onOpenChange, replacePreviewMap],
  );

  const loadGallery = useCallback(async () => {
    setListLoading(true);

    try {
      const list = await listUserImages();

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

    let cancelled = false;

    const loadPreviews = async () => {
      const next: Record<string, string> = {};

      for (const it of items) {
        if (cancelled) {
          break;
        }

        try {
          const blob = await fetchUserImageBlob(it.id);

          // `cancelled` is flipped by the effect cleanup; flow analysis can't
          // see that mutation across the await, so this guard is required.
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          if (cancelled) {
            break;
          }

          next[it.id] = URL.createObjectURL(blob);
        } catch {
          toast.error(t("imageGalleryLoadError"));
        }
      }

      if (!cancelled) {
        replacePreviewMap(next);
      } else {
        revokePreviewMap(next);
      }
    };

    void loadPreviews();

    return () => {
      cancelled = true;
    };
  }, [open, items, replacePreviewMap, t]);

  useEffect(
    () => () => {
      revokePreviewMap(previewRef.current);
      previewRef.current = {};
    },
    [],
  );

  const handleUploadPick = useCallback(
    async (files: FileList | null) => {
      if (!files?.length) {
        return;
      }

      const chosen = Array.from(files);
      const toUpload = chosen.filter((f) => f.size <= USER_IMAGE_MAX_BYTES);
      const skipped = chosen.length - toUpload.length;

      if (skipped > 0) {
        toast.error(t("imageGalleryFileTooLarge"));
      }

      if (toUpload.length === 0) {
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        return;
      }

      setUploading(true);

      try {
        for (const file of toUpload) {
          await uploadUserImage(file);
        }

        trackUmamiEvent("gallery_upload", { count: toUpload.length });
        await loadGallery();
      } catch {
        toast.error(t("imageGalleryUploadError"));
      } finally {
        setUploading(false);

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    },
    [loadGallery, t],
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
      trackUmamiEvent("gallery_image_rename");
      setRenameTarget(null);
      await loadGallery();
    } catch {
      toast.error(t("imageGalleryRenameError"));
    } finally {
      setRenameSaving(false);
    }
  }, [loadGallery, renameTarget, renameValue, t]);

  const submitDelete = useCallback(async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleteLoading(true);

    try {
      await deleteUserImage(deleteTarget.id);
      trackUmamiEvent("gallery_image_delete");
      setDeleteTarget(null);
      await loadGallery();
    } catch {
      toast.error(t("imageGalleryDeleteError"));
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteTarget, loadGallery, t]);

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      void handleUploadPick(e.target.files);
    },
    [handleUploadPick],
  );

  const handleUploadButtonClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleRenameDialogOpenChange = useCallback((v: boolean) => {
    if (!v) {
      setRenameTarget(null);
    }
  }, []);

  const handleRenameInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setRenameValue(e.target.value);
  }, []);

  const handleRenameCancelClick = useCallback(() => {
    setRenameTarget(null);
  }, []);

  const handleRenameSaveClick = useCallback(() => {
    void submitRename();
  }, [submitRename]);

  const handleDeleteDialogOpenChange = useCallback((v: boolean) => {
    if (!v) {
      setDeleteTarget(null);
    }
  }, []);

  const handleDeleteCancelClick = useCallback(() => {
    setDeleteTarget(null);
  }, []);

  const handleDeleteConfirmClick = useCallback(() => {
    void submitDelete();
  }, [submitDelete]);

  const menuAriaLabel = t("imageGalleryItemMenuAriaLabel");
  const renameLabel = t("imageGalleryRename");
  const deleteLabel = t("imageGalleryDelete");

  return (
    <>
      <Dialog onOpenChange={handleDialogOpenChange} open={open}>
        <DialogContent
          className="flex h-[min(85vh,92dvh)] max-h-[min(85vh,92dvh)] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
          showCloseButton
        >
          <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
            <DialogTitle>{onSelectImage ? t("imageGalleryPickTitle") : t("imageGalleryTitle")}</DialogTitle>
            <DialogDescription className="sr-only">
              {onSelectImage ? t("imageGalleryPickTitle") : t("imageGalleryTitle")}
            </DialogDescription>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <input
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                multiple
                onChange={handleFileInputChange}
                ref={fileInputRef}
                type="file"
              />
              <Button disabled={uploading || listLoading} onClick={handleUploadButtonClick} size="sm" type="button">
                {uploading ? (
                  <Loader2Icon aria-hidden className="size-4 animate-spin" />
                ) : (
                  <UploadIcon aria-hidden className="size-4" />
                )}
                <span className="ml-1.5">{t("imageGalleryUpload")}</span>
              </Button>
            </div>
          </DialogHeader>

          <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
            <ScrollArea className="absolute inset-0 h-full">
              <div className="px-6 py-4">
                {listLoading ? (
                  <div className="flex justify-center py-16">
                    <Loader2Icon aria-hidden className="size-8 animate-spin text-muted-foreground" />
                  </div>
                ) : items.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">{t("imageGalleryEmpty")}</p>
                ) : (
                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    {items.map((img) => (
                      <GalleryImageCard
                        deleteLabel={deleteLabel}
                        img={img}
                        key={img.id}
                        menuAriaLabel={menuAriaLabel}
                        onDelete={setDeleteTarget}
                        onOpenChange={onOpenChange}
                        onRename={openRename}
                        onSelectImage={onSelectImage}
                        previewSrc={previewById[img.id]}
                        renameLabel={renameLabel}
                      />
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      <GalleryRenameDialog
        onCancel={handleRenameCancelClick}
        onOpenChange={handleRenameDialogOpenChange}
        onSave={handleRenameSaveClick}
        onValueChange={handleRenameInputChange}
        open={Boolean(renameTarget)}
        saving={renameSaving}
        value={renameValue}
      />

      <GalleryDeleteDialog
        loading={deleteLoading}
        onCancel={handleDeleteCancelClick}
        onConfirm={handleDeleteConfirmClick}
        onOpenChange={handleDeleteDialogOpenChange}
        open={Boolean(deleteTarget)}
      />
    </>
  );
};
