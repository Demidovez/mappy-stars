"use client";

import { UploadIcon } from "lucide-react";

import { DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import type { ChangeEvent, RefObject } from "react";

type GalleryDialogHeaderProps = {
  description: string;
  fileInputRef: RefObject<HTMLInputElement | null>;
  listLoading: boolean;
  title: string;
  uploading: boolean;
  uploadLabel: string;
  onFileInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUploadClick: () => void;
};

export const GalleryDialogHeader = ({
  title,
  description,
  fileInputRef,
  onFileInputChange,
  onUploadClick,
  uploading,
  listLoading,
  uploadLabel,
}: GalleryDialogHeaderProps) => {
  return (
    <DialogHeader className="shrink-0 py-4 pl-8 pr-16 sm:pl-10 sm:pr-20">
      <div className="flex min-w-0 items-center gap-3">
        <DialogTitle className="min-w-0 truncate text-xl font-semibold text-foreground sm:text-2xl">
          {title}
        </DialogTitle>
        <div className="ml-auto flex items-center gap-2">
          <input
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,.svg"
            className="hidden"
            multiple
            onChange={onFileInputChange}
            ref={fileInputRef}
            type="file"
          />
          <PrimaryButton
            className="h-10! min-w-0! px-6! text-base! font-medium!"
            disabled={uploading || listLoading}
            loading={uploading}
            onClick={onUploadClick}
            type="button"
          >
            <UploadIcon aria-hidden className="size-4 shrink-0" />
            {uploadLabel}
          </PrimaryButton>
        </div>
      </div>
      <DialogDescription className="sr-only">{description}</DialogDescription>
    </DialogHeader>
  );
};
