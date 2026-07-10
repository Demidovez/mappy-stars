import { fetchUserImageBlob, fetchUserImagePreviewBlob } from "@/shared/api";
import { shouldUseOriginalSvgForGalleryPreview } from "@/shared/lib/gallery-svg-preview";

import { getGalleryPreviewUrl, setGalleryPreviewUrl } from "./gallery-preview-cache";

import type { UserImageSummary } from "@/shared/api/types";

/** Max concurrent thumb fetches — keeps the grid responsive without hammering the API. */
const GALLERY_PREVIEW_CONCURRENCY = 6;

type LoadGalleryThumbPreviewsInput = {
  existing: Record<string, string>;
  items: UserImageSummary[];
  isCancelled: () => boolean;
  onItemLoading: (imageId: string, loading: boolean) => void;
  onItemLoaded?: (imageId: string, url: string) => void;
};

async function loadGalleryThumbPreview(item: UserImageSummary): Promise<string> {
  const blob = shouldUseOriginalSvgForGalleryPreview(item.mimeType, item.sizeBytes)
    ? await fetchUserImageBlob(item.id)
    : await fetchUserImagePreviewBlob(item.id);

  return setGalleryPreviewUrl(item.id, blob);
}

export async function loadGalleryThumbPreviews(input: LoadGalleryThumbPreviewsInput): Promise<Record<string, string>> {
  const next: Record<string, string> = { ...input.existing };
  const toLoad: UserImageSummary[] = [];

  for (const item of input.items) {
    if (next[item.id]) {
      continue;
    }

    const cachedUrl = getGalleryPreviewUrl(item.id);

    if (cachedUrl) {
      next[item.id] = cachedUrl;
      input.onItemLoaded?.(item.id, cachedUrl);
      continue;
    }

    toLoad.push(item);
  }

  if (toLoad.length === 0 || input.isCancelled()) {
    return next;
  }

  for (const item of toLoad) {
    input.onItemLoading(item.id, true);
  }

  const pendingLoadingIds = new Set(toLoad.map((item) => item.id));

  try {
    let nextIndex = 0;

    const worker = async () => {
      while (!input.isCancelled()) {
        const index = nextIndex;

        nextIndex += 1;

        if (index >= toLoad.length) {
          return;
        }

        const item = toLoad[index];

        if (!item) {
          return;
        }

        try {
          const url = await loadGalleryThumbPreview(item);

          if (input.isCancelled()) {
            return;
          }

          next[item.id] = url;
          input.onItemLoaded?.(item.id, url);
        } catch {
          // No preview available — card keeps its placeholder icon.
        } finally {
          if (pendingLoadingIds.delete(item.id)) {
            input.onItemLoading(item.id, false);
          }
        }
      }
    };

    const workerCount = Math.min(GALLERY_PREVIEW_CONCURRENCY, toLoad.length);

    await Promise.all(Array.from({ length: workerCount }, () => worker()));
  } finally {
    for (const imageId of pendingLoadingIds) {
      input.onItemLoading(imageId, false);
    }
  }

  return next;
}
