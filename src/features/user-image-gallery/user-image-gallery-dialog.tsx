"use client";

import { ImageIcon, Loader2Icon, MoreVertical, UploadIcon } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { deleteUserImage, fetchUserImageBlob, listUserImages, renameUserImage, uploadUserImage } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  Dialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  ScrollArea,
} from "@/shared/ui";

import type { UserImageSummary } from "@/shared/api/types";

type UserImageGalleryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, a left-click on an image picks it and closes the dialog (e.g. editor layer). */
  onSelectImage?: (imageId: string) => void;
};

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Kept in sync with backend `USER_IMAGE_MAX_BYTES` in `user-images.constants.ts`. */
const USER_IMAGE_MAX_BYTES = 50 * 1024 * 1024;

function fileExtensionLabel(mimeType: string) {
  const ext = MIME_TO_EXT[mimeType] ?? mimeType.split("/").pop();

  return ext ? `.${ext}` : "";
}

function revokePreviewMap(map: Record<string, string>) {
  for (const url of Object.values(map)) {
    URL.revokeObjectURL(url);
  }
}

type GalleryImageCardProps = {
  img: UserImageSummary;
  previewSrc: string | undefined;
  onSelectImage: ((imageId: string) => void) | undefined;
  onOpenChange: (open: boolean) => void;
  onRename: (img: UserImageSummary) => void;
  onDelete: (img: UserImageSummary) => void;
  menuAriaLabel: string;
  renameLabel: string;
  deleteLabel: string;
};

function GalleryImageCard({
  img,
  previewSrc,
  onSelectImage,
  onOpenChange,
  onRename,
  onDelete,
  menuAriaLabel,
  renameLabel,
  deleteLabel,
}: GalleryImageCardProps) {
  const extLabel = fileExtensionLabel(img.mimeType);

  const handleClick = useCallback(() => {
    if (onSelectImage) {
      onSelectImage(img.id);
      onOpenChange(false);
    }
  }, [img.id, onSelectImage, onOpenChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();

        if (onSelectImage) {
          onSelectImage(img.id);
          onOpenChange(false);
        }
      }
    },
    [img.id, onSelectImage, onOpenChange],
  );

  const handleMenuButtonClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  }, []);

  const handleMenuButtonPointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  }, []);

  const handleRenameSelect = useCallback(() => {
    onRename(img);
  }, [img, onRename]);

  const handleDeleteSelect = useCallback(() => {
    onDelete(img);
  }, [img, onDelete]);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          className={cn(
            "group flex w-full flex-col gap-1.5 text-left outline-none",
            onSelectImage && "cursor-pointer select-none",
          )}
          onClick={onSelectImage ? handleClick : undefined}
        >
          <div
            className={cn(
              "relative aspect-square w-full min-h-0 shrink-0 overflow-hidden rounded-lg border border-border bg-muted/40",
              onSelectImage && "group-hover:border-primary/60",
              onSelectImage && "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
            role={onSelectImage ? "button" : undefined}
            tabIndex={onSelectImage ? 0 : undefined}
            aria-label={onSelectImage ? `${img.displayName}${extLabel}` : undefined}
            onKeyDown={onSelectImage ? handleKeyDown : undefined}
          >
            {previewSrc ? (
              <Image
                src={previewSrc}
                alt=""
                fill
                className="object-cover"
                sizes="(max-width: 640px) 22vw, 180px"
                draggable={false}
                unoptimized
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <ImageIcon className="size-10 text-muted-foreground/50" aria-hidden />
              </div>
            )}
          </div>
          <div className="flex min-w-0 items-center gap-0.5">
            <span
              className="min-w-0 flex-1 truncate text-left text-xs font-medium text-foreground"
              title={`${img.displayName}${extLabel}`}
              aria-hidden={onSelectImage ? true : undefined}
            >
              {img.displayName}
              {extLabel}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={menuAriaLabel}
                  onClick={handleMenuButtonClick}
                  onPointerDown={handleMenuButtonPointerDown}
                >
                  <MoreVertical className="size-3.5" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-32">
                <DropdownMenuItem onSelect={handleRenameSelect}>{renameLabel}</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={handleDeleteSelect}>
                  {deleteLabel}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onSelect={handleRenameSelect}>{renameLabel}</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive" onSelect={handleDeleteSelect}>
          {deleteLabel}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function UserImageGalleryDialog({ open, onOpenChange, onSelectImage }: UserImageGalleryDialogProps) {
  const { t } = useLocale();
  const { session } = useAuth();
  const [items, setItems] = useState<UserImageSummary[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewById, setPreviewById] = useState<Record<string, string>>({});
  const previewRef = useRef<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [renameTarget, setRenameTarget] = useState<UserImageSummary | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserImageSummary | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const replacePreviewMap = useCallback((next: Record<string, string>) => {
    revokePreviewMap(previewRef.current);
    previewRef.current = next;
    setPreviewById(next);
  }, []);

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
      replacePreviewMap({});

      return;
    }

    if (!session?.user) {
      onOpenChange(false);

      return;
    }

    void loadGallery();
  }, [open, session?.user, loadGallery, onOpenChange, replacePreviewMap]);

  useEffect(() => {
    if (!open || items.length === 0) {
      replacePreviewMap({});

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

  const handleRenameInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void submitRename();
      }
    },
    [submitRename],
  );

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
      <Dialog open={open} onOpenChange={onOpenChange}>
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
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={handleFileInputChange}
              />
              <Button type="button" size="sm" disabled={uploading || listLoading} onClick={handleUploadButtonClick}>
                {uploading ? (
                  <Loader2Icon className="size-4 animate-spin" aria-hidden />
                ) : (
                  <UploadIcon className="size-4" aria-hidden />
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
                    <Loader2Icon className="size-8 animate-spin text-muted-foreground" aria-hidden />
                  </div>
                ) : items.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">{t("imageGalleryEmpty")}</p>
                ) : (
                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    {items.map((img) => (
                      <GalleryImageCard
                        key={img.id}
                        img={img}
                        previewSrc={previewById[img.id]}
                        onSelectImage={onSelectImage}
                        onOpenChange={onOpenChange}
                        onRename={openRename}
                        onDelete={setDeleteTarget}
                        menuAriaLabel={menuAriaLabel}
                        renameLabel={renameLabel}
                        deleteLabel={deleteLabel}
                      />
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(renameTarget)} onOpenChange={handleRenameDialogOpenChange}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>{t("imageGalleryRenameTitle")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <Label htmlFor="gallery-rename-input">{t("imageGalleryRenameLabel")}</Label>
            <Input
              id="gallery-rename-input"
              value={renameValue}
              onChange={handleRenameInputChange}
              maxLength={255}
              onKeyDown={handleRenameInputKeyDown}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleRenameCancelClick}>
              {t("imageGalleryCancel")}
            </Button>
            <Button type="button" disabled={renameSaving} onClick={handleRenameSaveClick}>
              {renameSaving ? <Loader2Icon className="size-4 animate-spin" aria-hidden /> : null}
              {t("imageGalleryRenameSave")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={handleDeleteDialogOpenChange}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>{t("imageGalleryDeleteConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("imageGalleryDeleteConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleDeleteCancelClick}>
              {t("imageGalleryCancel")}
            </Button>
            <Button type="button" variant="destructive" disabled={deleteLoading} onClick={handleDeleteConfirmClick}>
              {deleteLoading ? <Loader2Icon className="size-4 animate-spin" aria-hidden /> : null}
              {t("imageGalleryDeleteConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
