"use client";

import { ImageIcon, Loader2Icon, MoreVertical, UploadIcon } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import {
  deleteUserImage,
  fetchUserImageBlob,
  listUserImages,
  renameUserImage,
  uploadUserImage,
} from "@/shared/api";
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

export function UserImageGalleryDialog({
  open,
  onOpenChange,
  onSelectImage,
}: UserImageGalleryDialogProps) {
  const { t } = useLocale();
  const { session } = useAuth();

  const [items, setItems] = useState<UserImageSummary[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewById, setPreviewById] = useState<Record<string, string>>({});
  const previewRef = useRef<Record<string, string>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [renameTarget, setRenameTarget] = useState<UserImageSummary | null>(
    null,
  );
  const [renameValue, setRenameValue] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<UserImageSummary | null>(
    null,
  );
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

    void (async () => {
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
    })();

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

  const handleUploadPick = async (files: FileList | null) => {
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
  };

  const openRename = (img: UserImageSummary) => {
    setRenameTarget(img);
    setRenameValue(img.displayName);
  };

  const submitRename = async () => {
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
  };

  const submitDelete = async () => {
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
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="flex h-[min(85vh,92dvh)] max-h-[min(85vh,92dvh)] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
          showCloseButton
        >
          <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
            <DialogTitle>
              {onSelectImage
                ? t("imageGalleryPickTitle")
                : t("imageGalleryTitle")}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {onSelectImage
                ? t("imageGalleryPickTitle")
                : t("imageGalleryTitle")}
            </DialogDescription>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(e) => void handleUploadPick(e.target.files)}
              />
              <Button
                type="button"
                size="sm"
                disabled={uploading || listLoading}
                onClick={() => fileInputRef.current?.click()}
              >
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
                    <Loader2Icon
                      className="size-8 animate-spin text-muted-foreground"
                      aria-hidden
                    />
                  </div>
                ) : items.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    {t("imageGalleryEmpty")}
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    {items.map((img) => {
                      const extLabel = fileExtensionLabel(img.mimeType);

                      return (
                        <ContextMenu key={img.id}>
                          <ContextMenuTrigger asChild>
                            <div
                              className={cn(
                                "group flex w-full flex-col gap-1.5 text-left outline-none",
                                onSelectImage && "cursor-pointer select-none",
                              )}
                              onClick={
                                onSelectImage
                                  ? () => {
                                      onSelectImage(img.id);
                                      onOpenChange(false);
                                    }
                                  : undefined
                              }
                            >
                              <div
                                className={cn(
                                  "relative aspect-square w-full min-h-0 shrink-0 overflow-hidden rounded-lg border border-border bg-muted/40",
                                  onSelectImage &&
                                    "group-hover:border-primary/60",
                                  onSelectImage &&
                                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                )}
                                role={onSelectImage ? "button" : undefined}
                                tabIndex={onSelectImage ? 0 : undefined}
                                aria-label={
                                  onSelectImage
                                    ? `${img.displayName}${extLabel}`
                                    : undefined
                                }
                                onKeyDown={
                                  onSelectImage
                                    ? (e) => {
                                        if (
                                          e.key === "Enter" ||
                                          e.key === " "
                                        ) {
                                          e.preventDefault();
                                          onSelectImage(img.id);
                                          onOpenChange(false);
                                        }
                                      }
                                    : undefined
                                }
                              >
                                {previewById[img.id] ? (
                                  <Image
                                    src={previewById[img.id]}
                                    alt=""
                                    fill
                                    className="object-cover"
                                    sizes="(max-width: 640px) 22vw, 180px"
                                    draggable={false}
                                    unoptimized
                                  />
                                ) : (
                                  <div className="flex size-full items-center justify-center">
                                    <ImageIcon
                                      className="size-10 text-muted-foreground/50"
                                      aria-hidden
                                    />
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
                                      aria-label={t(
                                        "imageGalleryItemMenuAriaLabel",
                                      )}
                                      onClick={(e) => e.stopPropagation()}
                                      onPointerDown={(e) => e.stopPropagation()}
                                    >
                                      <MoreVertical
                                        className="size-3.5"
                                        aria-hidden
                                      />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent
                                    align="end"
                                    className="min-w-32"
                                  >
                                    <DropdownMenuItem
                                      onSelect={() => openRename(img)}
                                    >
                                      {t("imageGalleryRename")}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      variant="destructive"
                                      onSelect={() => setDeleteTarget(img)}
                                    >
                                      {t("imageGalleryDelete")}
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                          </ContextMenuTrigger>
                          <ContextMenuContent>
                            <ContextMenuItem onSelect={() => openRename(img)}>
                              {t("imageGalleryRename")}
                            </ContextMenuItem>
                            <ContextMenuSeparator />
                            <ContextMenuItem
                              variant="destructive"
                              onSelect={() => setDeleteTarget(img)}
                            >
                              {t("imageGalleryDelete")}
                            </ContextMenuItem>
                          </ContextMenuContent>
                        </ContextMenu>
                      );
                    })}
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(renameTarget)}
        onOpenChange={(v) => {
          if (!v) {
            setRenameTarget(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>{t("imageGalleryRenameTitle")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <Label htmlFor="gallery-rename-input">
              {t("imageGalleryRenameLabel")}
            </Label>
            <Input
              id="gallery-rename-input"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              maxLength={255}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void submitRename();
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRenameTarget(null)}
            >
              {t("imageGalleryCancel")}
            </Button>
            <Button
              type="button"
              disabled={renameSaving}
              onClick={() => void submitRename()}
            >
              {renameSaving ? (
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
              ) : null}
              {t("imageGalleryRenameSave")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => {
          if (!v) {
            setDeleteTarget(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>{t("imageGalleryDeleteConfirmTitle")}</DialogTitle>
            <DialogDescription>
              {t("imageGalleryDeleteConfirmDescription")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
            >
              {t("imageGalleryCancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteLoading}
              onClick={() => void submitDelete()}
            >
              {deleteLoading ? (
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
              ) : null}
              {t("imageGalleryDeleteConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
