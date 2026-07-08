import type { GalleryCardLabels } from "../user-image-gallery-dialog.types";
import type { UserImageSummary } from "@/shared/api/types";
import type { GalleryListSortOption } from "@/shared/lib/gallery-list-view";

export const EMPTY_GALLERY_ITEMS: UserImageSummary[] = [];

export type UseUserImageGalleryDialogOptions = {
  open: boolean;
  allowedTypeExtensions?: readonly string[];
  onOpenChange: (open: boolean) => void;
};

export const GALLERY_SORT_OPTIONS: Array<{ label: string; value: GalleryListSortOption }> = [
  { value: "created-desc", label: "Newest first" },
  { value: "created-asc", label: "Oldest first" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "size-desc", label: "Largest first" },
  { value: "size-asc", label: "Smallest first" },
];

export const GALLERY_CARD_LABELS: GalleryCardLabels = {
  menuAriaLabel: "Open menu",
  renameLabel: "Rename",
  deleteLabel: "Delete",
  downloadLabel: "Download",
  selectLabel: "Select",
};

export const GALLERY_TOOLBAR_LABELS = {
  noResultsLabel: "No images match your filters.",
  searchPlaceholder: "Search images",
  sortLabel: "Sort images",
  typeFilterAriaLabel: "Filter by file type",
} as const;
