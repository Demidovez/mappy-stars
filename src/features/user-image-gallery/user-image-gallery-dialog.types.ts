import type { UserImageSummary } from "@/shared/api/types";
import type { ChangeEvent } from "react";

export const GALLERY_SKELETON_COUNT = 8;

export type UserImageGalleryDialogProps = {
  open: boolean;
  /** When set, gallery list is limited to these file extensions (e.g. `["svg"]`). */
  allowedTypeExtensions?: readonly string[];
  onOpenChange: (open: boolean) => void;
  /** When set, a left-click on an image picks it and closes the dialog (e.g. editor layer). */
  onSelectImage?: (imageId: string) => void;
};

export type GalleryCardLabels = {
  deleteLabel: string;
  downloadLabel: string;
  menuAriaLabel: string;
  renameLabel: string;
  selectLabel: string;
};

export type GalleryDialogRenameState = {
  open: boolean;
  saving: boolean;
  target: null | UserImageSummary;
  value: string;
  onCancel: () => void;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
};

export type GalleryDialogDeleteState = {
  loading: boolean;
  open: boolean;
  imageName?: string;
  onCancel: () => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
};
