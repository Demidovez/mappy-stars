import { ImageIcon, MoreVertical } from "lucide-react";
import Image from "next/image";
import { useCallback } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";

import { fileExtensionLabel } from "./image-helpers";

import type { UserImageSummary } from "@/shared/api/types";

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

export const GalleryImageCard = ({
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
