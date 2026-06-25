import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearGalleryPreviewBrowserCache,
  evictGalleryPreviewBrowserCache,
  extractGalleryPreviewImageId,
  galleryPreviewThumbRequestUrl,
  readGalleryPreviewBrowserCache,
  resolveGalleryPreviewThumbResponse,
  storeGalleryPreviewBrowserCache,
  syncGalleryPreviewBrowserCache,
} from "@/shared/api/gallery-preview-browser-cache";

describe("galleryPreviewBrowserCache", () => {
  const cacheStore = new Map<string, Response>();

  afterEach(() => {
    cacheStore.clear();
    vi.unstubAllGlobals();
  });

  function stubCachesApi() {
    const cache = {
      delete: vi.fn((request: Request | string) => {
        const url = typeof request === "string" ? request : request.url;

        return cacheStore.delete(url);
      }),
      keys: vi.fn(() => [...cacheStore.keys()].map((url) => new Request(url))),
      match: vi.fn((url: string) => cacheStore.get(url)),
      put: vi.fn((url: string, response: Response) => {
        cacheStore.set(url, response);
      }),
    };

    vi.stubGlobal("caches", {
      delete: vi.fn(() => {
        cacheStore.clear();

        return true;
      }),
      open: vi.fn(() => cache),
    });
  }

  it("builds stable thumb request urls", () => {
    expect(galleryPreviewThumbRequestUrl("abc")).toContain("/user-images/abc/thumb");
    expect(extractGalleryPreviewImageId(galleryPreviewThumbRequestUrl("abc"))).toBe("abc");
  });

  it("reads and stores preview responses", async () => {
    stubCachesApi();

    const imageId = "img-1";

    const response = new Response("thumb", {
      headers: { "Content-Type": "image/webp" },
      status: 200,
    });

    await storeGalleryPreviewBrowserCache(imageId, response);

    const blob = await readGalleryPreviewBrowserCache(imageId);

    expect(blob).toBeTruthy();
    expect(await blob?.text()).toBe("thumb");
  });

  it("evicts stale ids and clears the cache bucket", async () => {
    stubCachesApi();

    await storeGalleryPreviewBrowserCache("keep", new Response("ok", { status: 200 }));
    await storeGalleryPreviewBrowserCache("drop", new Response("ok", { status: 200 }));

    await evictGalleryPreviewBrowserCache("drop");
    await syncGalleryPreviewBrowserCache(["keep"]);

    expect(await readGalleryPreviewBrowserCache("drop")).toBeUndefined();
    expect(await readGalleryPreviewBrowserCache("keep")).toBeTruthy();

    await clearGalleryPreviewBrowserCache();

    expect(await readGalleryPreviewBrowserCache("keep")).toBeUndefined();
  });

  it("returns cached blob for 304 Not Modified responses", async () => {
    stubCachesApi();

    const imageId = "img-1";

    await storeGalleryPreviewBrowserCache(imageId, new Response("thumb", { status: 200 }));

    const blob = await resolveGalleryPreviewThumbResponse(
      imageId,
      new Response(null, { status: 304, statusText: "Not Modified" }),
    );

    expect(await blob.text()).toBe("thumb");
  });

  it("throws when 304 has no cached thumbnail", async () => {
    stubCachesApi();

    await expect(
      resolveGalleryPreviewThumbResponse("missing", new Response(null, { status: 304, statusText: "Not Modified" })),
    ).rejects.toThrow("Failed to load thumbnail");
  });
});
