import { getApiBaseUrl } from "./api-base-url";

const GALLERY_PREVIEW_BROWSER_CACHE = "mappy-gallery-previews-v1";

function isBrowserCacheAvailable(): boolean {
  return typeof caches !== "undefined";
}

export function galleryPreviewThumbRequestUrl(imageId: string): string {
  return `${getApiBaseUrl()}/user-images/${imageId}/thumb`;
}

export function extractGalleryPreviewImageId(requestUrl: string): string | undefined {
  const match = /\/user-images\/([^/]+)\/thumb$/.exec(requestUrl);

  return match?.[1];
}

export async function readGalleryPreviewBrowserCache(imageId: string): Promise<Blob | undefined> {
  if (!isBrowserCacheAvailable()) {
    return undefined;
  }

  const cache = await caches.open(GALLERY_PREVIEW_BROWSER_CACHE);
  const response = await cache.match(galleryPreviewThumbRequestUrl(imageId));

  if (!response?.ok) {
    return undefined;
  }

  return response.blob();
}

export async function storeGalleryPreviewBrowserCache(imageId: string, response: Response): Promise<void> {
  if (!isBrowserCacheAvailable() || !response.ok) {
    return;
  }

  const cache = await caches.open(GALLERY_PREVIEW_BROWSER_CACHE);

  await cache.put(galleryPreviewThumbRequestUrl(imageId), response.clone());
}

export async function resolveGalleryPreviewThumbResponse(imageId: string, response: Response): Promise<Blob> {
  if (response.ok) {
    await storeGalleryPreviewBrowserCache(imageId, response);

    return response.blob();
  }

  if (response.status === 304) {
    const cachedBlob = await readGalleryPreviewBrowserCache(imageId);

    if (cachedBlob) {
      return cachedBlob;
    }

    const revalidatedBlob = await response.blob();

    if (revalidatedBlob.size > 0) {
      return revalidatedBlob;
    }

    throw new Error("Failed to load thumbnail");
  }

  const text = await response.text();

  throw new Error(text || response.statusText || "Failed to load thumbnail");
}

export async function evictGalleryPreviewBrowserCache(imageId: string): Promise<void> {
  if (!isBrowserCacheAvailable()) {
    return;
  }

  const cache = await caches.open(GALLERY_PREVIEW_BROWSER_CACHE);

  await cache.delete(galleryPreviewThumbRequestUrl(imageId));
}

export async function syncGalleryPreviewBrowserCache(validImageIds: Iterable<string>): Promise<void> {
  if (!isBrowserCacheAvailable()) {
    return;
  }

  const valid = new Set(validImageIds);
  const cache = await caches.open(GALLERY_PREVIEW_BROWSER_CACHE);
  const requests = await cache.keys();

  await Promise.all(
    requests.map(async (request) => {
      const imageId = extractGalleryPreviewImageId(request.url);

      if (imageId && !valid.has(imageId)) {
        await cache.delete(request);
      }
    }),
  );
}

export async function clearGalleryPreviewBrowserCache(): Promise<void> {
  if (!isBrowserCacheAvailable()) {
    return;
  }

  await caches.delete(GALLERY_PREVIEW_BROWSER_CACHE);
}
