import { fetchUserImageBlob, fetchUserImagePreviewBlob } from "@/shared/api";
import { shouldUseOriginalSvgForGalleryPreview } from "@/shared/lib/gallery-svg-preview";

import { getGalleryPreviewUrl, setGalleryPreviewUrl } from "./gallery-preview-cache";

import type { UserImageSummary } from "@/shared/api/types";

export async function loadGalleryThumbPreviews(input: {
  existing: Record<string, string>;
  items: UserImageSummary[];
  isCancelled: () => boolean;
  onItemLoading: (imageId: string, loading: boolean) => void;
}): Promise<Record<string, string>> {
  const next: Record<string, string> = { ...input.existing };

  for (const item of input.items) {
    if (input.isCancelled()) {
      break;
    }

    if (next[item.id]) {
      continue;
    }

    const cachedUrl = getGalleryPreviewUrl(item.id);

    if (cachedUrl) {
      next[item.id] = cachedUrl;
      continue;
    }

    input.onItemLoading(item.id, true);

    try {
      const blob = shouldUseOriginalSvgForGalleryPreview(item.mimeType, item.sizeBytes)
        ? await fetchUserImageBlob(item.id)
        : await fetchUserImagePreviewBlob(item.id);

      if (input.isCancelled()) {
        break;
      }

      next[item.id] = setGalleryPreviewUrl(item.id, blob);
    } catch {
      // No preview available — card keeps its placeholder icon.
    } finally {
      input.onItemLoading(item.id, false);
    }
  }

  return next;
}
