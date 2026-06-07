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
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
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
  deleteLabel: string;
  img: UserImageSummary;
  menuAriaLabel: string;
  onSelectImage: ((imageId: string) => void) | undefined;
  previewSrc: string | undefined;
  renameLabel: string;
  onDelete: (img: UserImageSummary) => void;
  onOpenChange: (open: boolean) => void;
  onRename: (img: UserImageSummary) => void;
};

const GalleryImageCard = ({
  img,
  previewSrc,
  onSelectImage,
  onOpenChange,
  onRename,
  onDelete,
  menuAriaLabel,
  renameLabel,
  deleteLabel,
}: GalleryImageCardProps) => {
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
        {/* role/tabIndex and the click+key handlers are all gated on the same
            `onSelectImage`, so the element is always a proper button when
            interactive — the rule just can't correlate the two conditionals. */}
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div
          aria-label={onSelectImage ? `${img.displayName}${extLabel}` : undefined}
          className={cn(
            "group flex w-full flex-col gap-1.5 rounded-lg text-left outline-none",
            onSelectImage && "cursor-pointer select-none",
            onSelectImage && "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
          onClick={onSelectImage ? handleClick : undefined}
          onKeyDown={onSelectImage ? handleKeyDown : undefined}
          role={onSelectImage ? "button" : undefined}
          tabIndex={onSelectImage ? 0 : undefined}
        >
          <div
            className={cn(
              "relative aspect-square w-full min-h-0 shrink-0 overflow-hidden rounded-lg border border-border bg-muted/40",
              onSelectImage && "group-hover:border-primary/60",
            )}
          >
            {previewSrc ? (
              <Image
                alt=""
                className="object-cover"
                draggable={false}
                fill
                sizes="(max-width: 640px) 22vw, 180px"
                src={previewSrc}
                unoptimized
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <ImageIcon aria-hidden className="size-10 text-muted-foreground/50" />
              </div>
            )}
          </div>
          <div className="flex min-w-0 items-center gap-0.5">
            <span
              aria-hidden={onSelectImage ? true : undefined}
              className="min-w-0 flex-1 truncate text-left text-xs font-medium text-foreground"
              title={`${img.displayName}${extLabel}`}
            >
              {img.displayName}
              {extLabel}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  aria-label={menuAriaLabel}
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={handleMenuButtonClick}
                  onPointerDown={handleMenuButtonPointerDown}
                  type="button"
                >
                  <MoreVertical aria-hidden className="size-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-32">
                <DropdownMenuItem onSelect={handleRenameSelect}>{renameLabel}</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={handleDeleteSelect} variant="destructive">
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
        <ContextMenuItem onSelect={handleDeleteSelect} variant="destructive">
          {deleteLabel}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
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
      <Dialog onOpenChange={onOpenChange} open={open}>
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

      <Dialog onOpenChange={handleRenameDialogOpenChange} open={Boolean(renameTarget)}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>{t("imageGalleryRenameTitle")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <Label htmlFor="gallery-rename-input">{t("imageGalleryRenameLabel")}</Label>
            <Input
              id="gallery-rename-input"
              maxLength={255}
              onChange={handleRenameInputChange}
              onKeyDown={handleRenameInputKeyDown}
              value={renameValue}
            />
          </div>
          <DialogFooter>
            <Button onClick={handleRenameCancelClick} type="button" variant="outline">
              {t("imageGalleryCancel")}
            </Button>
            <Button disabled={renameSaving} onClick={handleRenameSaveClick} type="button">
              {renameSaving ? <Loader2Icon aria-hidden className="size-4 animate-spin" /> : null}
              {t("imageGalleryRenameSave")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog onOpenChange={handleDeleteDialogOpenChange} open={Boolean(deleteTarget)}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>{t("imageGalleryDeleteConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("imageGalleryDeleteConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={handleDeleteCancelClick} type="button" variant="outline">
              {t("imageGalleryCancel")}
            </Button>
            <Button disabled={deleteLoading} onClick={handleDeleteConfirmClick} type="button" variant="destructive">
              {deleteLoading ? <Loader2Icon aria-hidden className="size-4 animate-spin" /> : null}
              {t("imageGalleryDeleteConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
