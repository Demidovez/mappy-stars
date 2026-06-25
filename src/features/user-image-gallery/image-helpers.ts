import { normalizeSubscriptionTier, userHasPlusPlan } from "@/shared/lib/billing-tier";

const MIB = 1024 * 1024;

export const USER_IMAGE_FREE_MAX_COUNT = 10;
export const USER_IMAGE_PLUS_MAX_COUNT = 1000;
export const USER_IMAGE_FREE_MAX_BYTES = 10 * MIB;
export const USER_IMAGE_PLUS_MAX_BYTES = 300 * MIB;

/** Kept in sync with backend `USER_IMAGE_PLUS_MAX_BYTES`. */
export const USER_IMAGE_MAX_BYTES = USER_IMAGE_PLUS_MAX_BYTES;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

function hasPlusGalleryTier(tier: string | undefined): boolean {
  const normalized = normalizeSubscriptionTier(tier);

  return userHasPlusPlan(tier) || normalized === "PRO";
}

export function maxGalleryCountForTier(tier: string | undefined): number {
  return hasPlusGalleryTier(tier) ? USER_IMAGE_PLUS_MAX_COUNT : USER_IMAGE_FREE_MAX_COUNT;
}

export function maxGalleryBytesForTier(tier: string | undefined): number {
  return hasPlusGalleryTier(tier) ? USER_IMAGE_PLUS_MAX_BYTES : USER_IMAGE_FREE_MAX_BYTES;
}

export function fileExtensionLabel(mimeType: string) {
  const ext = MIME_TO_EXT[mimeType] ?? mimeType.split("/").pop();

  return ext ? `.${ext}` : "";
}

export function revokePreviewMap(map: Record<string, string>) {
  for (const url of Object.values(map)) {
    URL.revokeObjectURL(url);
  }
}

export function downloadFileName(displayName: string, mimeType: string): string {
  return `${displayName}${fileExtensionLabel(mimeType)}`;
}
