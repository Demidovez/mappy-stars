const previewUrlByImageId = new Map<string, string>();

export function getGalleryPreviewUrl(imageId: string): string | undefined {
  return previewUrlByImageId.get(imageId);
}

export function setGalleryPreviewUrl(imageId: string, blob: Blob): string {
  const existing = previewUrlByImageId.get(imageId);

  if (existing) {
    return existing;
  }

  const url = URL.createObjectURL(blob);

  previewUrlByImageId.set(imageId, url);

  return url;
}

export function evictGalleryPreview(imageId: string): void {
  const url = previewUrlByImageId.get(imageId);

  if (!url) {
    return;
  }

  URL.revokeObjectURL(url);
  previewUrlByImageId.delete(imageId);
}

export function syncGalleryPreviewCache(validImageIds: Iterable<string>): void {
  const valid = new Set(validImageIds);

  for (const [imageId, url] of previewUrlByImageId) {
    if (valid.has(imageId)) {
      continue;
    }

    URL.revokeObjectURL(url);
    previewUrlByImageId.delete(imageId);
  }
}

export function buildGalleryPreviewMap(imageIds: readonly string[]): Record<string, string> {
  const map: Record<string, string> = {};

  for (const imageId of imageIds) {
    const url = previewUrlByImageId.get(imageId);

    if (url) {
      map[imageId] = url;
    }
  }

  return map;
}

/** Revoke session-only blob URLs; URLs retained in the module cache are left alive. */
export function releaseDetachedPreviewUrls(urls: Record<string, string>): void {
  for (const [imageId, url] of Object.entries(urls)) {
    if (previewUrlByImageId.get(imageId) === url) {
      continue;
    }

    URL.revokeObjectURL(url);
  }
}

export function clearGalleryPreviewCache(): void {
  for (const url of previewUrlByImageId.values()) {
    URL.revokeObjectURL(url);
  }

  previewUrlByImageId.clear();
}
