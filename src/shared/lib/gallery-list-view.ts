import { type UserImageSummary } from "@/shared/api/types";

export type GalleryListSortOption =
  | "created-asc"
  | "created-desc"
  | "name-asc"
  | "name-desc"
  | "size-asc"
  | "size-desc";

export const DEFAULT_GALLERY_LIST_SORT: GalleryListSortOption = "created-desc";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

function extensionLabel(mimeType: string): string {
  const ext = MIME_TO_EXT[mimeType] ?? mimeType.split("/").pop();

  return ext ? `.${ext}` : "";
}

export function filterGalleryImagesByQuery(images: UserImageSummary[], query: string): UserImageSummary[] {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return images;
  }

  return images.filter((image) => {
    const haystack = `${image.displayName}${extensionLabel(image.mimeType)}`.toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

function compareByName(left: UserImageSummary, right: UserImageSummary): number {
  return left.displayName.localeCompare(right.displayName, undefined, { sensitivity: "base" });
}

function compareByCreatedAt(left: UserImageSummary, right: UserImageSummary): number {
  return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
}

function compareBySize(left: UserImageSummary, right: UserImageSummary): number {
  return left.sizeBytes - right.sizeBytes;
}

export function sortGalleryImages(images: UserImageSummary[], sort: GalleryListSortOption): UserImageSummary[] {
  const sorted = [...images];

  switch (sort) {
    case "created-asc":
      sorted.sort(compareByCreatedAt);
      break;
    case "name-asc":
      sorted.sort(compareByName);
      break;
    case "name-desc":
      sorted.sort((left, right) => compareByName(right, left));
      break;
    case "size-asc":
      sorted.sort(compareBySize);
      break;
    case "size-desc":
      sorted.sort((left, right) => compareBySize(right, left));
      break;
    case "created-desc":
    default:
      sorted.sort((left, right) => compareByCreatedAt(right, left));
      break;
  }

  return sorted;
}
