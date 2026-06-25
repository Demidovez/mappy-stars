import { maxGalleryBytesForTier, maxGalleryCountForTier } from "@/features/user-image-gallery/image-helpers";

export type GalleryUploadPlan = {
  maxBytes: number;
  maxCount: number;
  remainingSlots: number;
  showOversizedToast: boolean;
  showPlusQuotaToast: boolean;
  showPlusUpgrade: boolean;
  toUpload: File[];
};

export function planGalleryUpload(input: {
  currentCount: number;
  files: File[];
  hasPlusPlan: boolean;
  subscriptionTier: string | undefined;
}): GalleryUploadPlan {
  const maxCount = maxGalleryCountForTier(input.subscriptionTier);
  const maxBytes = maxGalleryBytesForTier(input.subscriptionTier);
  const remainingSlots = Math.max(0, maxCount - input.currentCount);
  const withinSize = input.files.filter((file) => file.size <= maxBytes);
  const oversizedCount = input.files.length - withinSize.length;

  if (remainingSlots === 0) {
    return {
      maxBytes,
      maxCount,
      remainingSlots,
      toUpload: [],
      showPlusUpgrade: !input.hasPlusPlan,
      showPlusQuotaToast: input.hasPlusPlan,
      showOversizedToast: false,
    };
  }

  if (oversizedCount > 0 && !input.hasPlusPlan) {
    return {
      maxBytes,
      maxCount,
      remainingSlots,
      toUpload: [],
      showPlusUpgrade: true,
      showPlusQuotaToast: false,
      showOversizedToast: false,
    };
  }

  const toUpload = withinSize.slice(0, remainingSlots);
  const skippedQuota = withinSize.length - toUpload.length;

  return {
    maxBytes,
    maxCount,
    remainingSlots,
    toUpload,
    showPlusUpgrade: false,
    showPlusQuotaToast: input.hasPlusPlan && skippedQuota > 0,
    showOversizedToast: input.hasPlusPlan && oversizedCount > 0,
  };
}
