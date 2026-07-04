import { ImageIcon, MoreVertical } from "lucide-react";
import Image from "next/image";
import { useCallback, useRef } from "react";
import { toast } from "sonner";

import { fetchUserImageBlob } from "@/shared/api";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import {
  buttonVariants,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";
import { ICON_BUTTON_HOVER_CLASS } from "@/shared/ui/dropdown-item-interaction";
import { APP_DROPDOWN_PANEL_CLASS } from "@/widgets/header/app-dropdown-styles";

import { GALLERY_MENU_PANEL_CLASS, GalleryImageActionsMenu } from "./GalleryImageActionsMenu";
import { downloadFileName, fileExtensionLabel } from "./image-helpers";

import type { UserImageSummary } from "@/shared/api/types";

type GalleryImageCardProps = {
  deleteLabel: string;
  downloadLabel: string;
  img: UserImageSummary;
  menuAriaLabel: string;
  onSelectImage: ((imageId: string) => void) | undefined;
  previewLoading: boolean;
  previewSrc: string | undefined;
  renameLabel: string;
  selectLabel: string;
  onDelete: (img: UserImageSummary) => void;
  onOpenChange: (open: boolean) => void;
  onRename: (img: UserImageSummary) => void;
};

export const GalleryImageCard = ({
  img,
  previewSrc,
  previewLoading,
  onSelectImage,
  onOpenChange,
  onRename,
  onDelete,
  menuAriaLabel,
  renameLabel,
  deleteLabel,
  downloadLabel,
  selectLabel,
}: GalleryImageCardProps) => {
  const extLabel = fileExtensionLabel(img.mimeType);
  const suppressNextClickRef = useRef(false);

  const armClickSuppression = useCallback(() => {
    suppressNextClickRef.current = true;
    window.setTimeout(() => {
      suppressNextClickRef.current = false;
    }, 0);
  }, []);

  const handleNestedMenuOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        armClickSuppression();
      }
    },
    [armClickSuppression],
  );

  const handleClick = useCallback(() => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;

      return;
    }

    if (onSelectImage) {
      trackUmamiEvent("gallery_image_select");
      onSelectImage(img.id);
      onOpenChange(false);
    }
  }, [img.id, onSelectImage, onOpenChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();

        if (onSelectImage) {
          trackUmamiEvent("gallery_image_select");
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

  const downloadImage = useCallback(async () => {
    try {
      const blob = await fetchUserImageBlob(img.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = downloadFileName(img.displayName, img.mimeType);
      link.click();
      URL.revokeObjectURL(url);
      trackUmamiEvent("gallery_image_download");
    } catch {
      // Surface the failure instead of silently doing nothing (expired session, network
      // drop) — consistent with rename/delete/upload, which all toast on error.
      toast.error("Could not download the image. Please try again.");
    }
  }, [img.displayName, img.id, img.mimeType]);

  const handleDownloadSelect = useCallback(() => {
    void downloadImage();
  }, [downloadImage]);

  const menuProps = {
    deleteLabel,
    downloadLabel,
    renameLabel,
    onDelete: handleDeleteSelect,
    onDownload: handleDownloadSelect,
    onRename: handleRenameSelect,
  };

  return (
    <ContextMenu modal={false} onOpenChange={handleNestedMenuOpenChange}>
      <ContextMenuTrigger asChild>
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
          <div className="group/thumb relative aspect-square w-full min-h-0 shrink-0 overflow-hidden rounded-lg bg-muted/40">
            {previewSrc ? (
              <Image
                alt=""
                className={cn(img.mimeType === "image/svg+xml" ? "object-contain p-2" : "object-cover")}
                draggable={false}
                fill
                sizes="(max-width: 640px) 22vw, 180px"
                src={previewSrc}
                unoptimized
              />
            ) : previewLoading ? (
              <div className="absolute inset-0 animate-pulse bg-muted" />
            ) : (
              <div className="flex size-full items-center justify-center">
                <ImageIcon aria-hidden className="size-10 text-muted-foreground/50" />
              </div>
            )}

            {onSelectImage ? (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-primary opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover/thumb:opacity-100"
              >
                <div className="absolute inset-0 bg-black/12" />
                <span
                  className={cn(
                    buttonVariants({ size: "default", variant: "default" }),
                    "relative z-10 min-w-24 rounded-2xl px-5 shadow-sm",
                  )}
                >
                  {selectLabel}
                </span>
              </div>
            ) : null}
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
            <DropdownMenu modal={false} onOpenChange={handleNestedMenuOpenChange}>
              <DropdownMenuTrigger asChild>
                <button
                  aria-label={menuAriaLabel}
                  className={cn(
                    "inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                    ICON_BUTTON_HOVER_CLASS,
                  )}
                  onClick={handleMenuButtonClick}
                  onPointerDown={handleMenuButtonPointerDown}
                  type="button"
                >
                  <MoreVertical aria-hidden className="size-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className={cn(APP_DROPDOWN_PANEL_CLASS, GALLERY_MENU_PANEL_CLASS)}>
                <GalleryImageActionsMenu MenuItem={DropdownMenuItem} {...menuProps} />
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className={cn(APP_DROPDOWN_PANEL_CLASS, GALLERY_MENU_PANEL_CLASS)}>
        <GalleryImageActionsMenu MenuItem={ContextMenuItem} {...menuProps} />
      </ContextMenuContent>
    </ContextMenu>
  );
};
