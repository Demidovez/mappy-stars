import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearGalleryPreviewCache, setGalleryPreviewUrl } from "@/features/user-image-gallery/gallery-preview-cache";
import { loadGalleryThumbPreviews } from "@/features/user-image-gallery/gallery-preview-loader";

import type { UserImageSummary } from "@/shared/api/types";

const { fetchUserImageBlob, fetchUserImagePreviewBlob } = vi.hoisted(() => ({
  fetchUserImageBlob: vi.fn<(imageId: string) => Promise<Blob>>(),
  fetchUserImagePreviewBlob: vi.fn<(imageId: string) => Promise<Blob>>(),
}));

vi.mock("@/shared/api", () => ({
  fetchUserImageBlob,
  fetchUserImagePreviewBlob,
}));

function makeItem(id: string): UserImageSummary {
  return {
    createdAt: "2026-01-01T00:00:00.000Z",
    displayName: id,
    heightPx: 100,
    id,
    mimeType: "image/jpeg",
    sizeBytes: 1024,
    updatedAt: "2026-01-01T00:00:00.000Z",
    widthPx: 100,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  clearGalleryPreviewCache();
  fetchUserImagePreviewBlob.mockResolvedValue(new Blob(["preview"], { type: "image/jpeg" }));
});

afterEach(() => {
  clearGalleryPreviewCache();
});

describe("loadGalleryThumbPreviews", () => {
  it("fetches missing previews concurrently instead of one-by-one", async () => {
    let inFlight = 0;
    let maxInFlight = 0;

    fetchUserImagePreviewBlob.mockImplementation(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => {
        setTimeout(resolve, 5);
      });
      inFlight -= 1;

      return new Blob(["preview"], { type: "image/jpeg" });
    });

    const onItemLoaded = vi.fn();

    await loadGalleryThumbPreviews({
      existing: {},
      items: [makeItem("a"), makeItem("b"), makeItem("c")],
      isCancelled: () => false,
      onItemLoaded,
      onItemLoading: vi.fn(),
    });

    expect(fetchUserImagePreviewBlob).toHaveBeenCalledTimes(3);
    expect(maxInFlight).toBeGreaterThan(1);
    expect(onItemLoaded).toHaveBeenCalledTimes(3);
  });

  it("clears loading state when cancelled before workers process items", async () => {
    let loadingMarkedCount = 0;

    const loadingState: Record<string, boolean> = {};

    const result = await loadGalleryThumbPreviews({
      existing: {},
      items: [makeItem("a"), makeItem("b")],
      isCancelled: () => loadingMarkedCount >= 2,
      onItemLoading: (imageId, loading) => {
        if (loading) {
          loadingMarkedCount += 1;
          loadingState[imageId] = true;
        } else {
          delete loadingState[imageId];
        }
      },
    });

    expect(fetchUserImagePreviewBlob).not.toHaveBeenCalled();
    expect(loadingState).toEqual({});
    expect(result).toEqual({});
  });

  it("reuses cached preview urls without fetching", async () => {
    setGalleryPreviewUrl("cached", new Blob(["cached"], { type: "image/jpeg" }));

    const onItemLoaded = vi.fn();

    const result = await loadGalleryThumbPreviews({
      existing: {},
      items: [makeItem("cached"), makeItem("fresh")],
      isCancelled: () => false,
      onItemLoaded,
      onItemLoading: vi.fn(),
    });

    expect(fetchUserImagePreviewBlob).toHaveBeenCalledTimes(1);
    expect(fetchUserImagePreviewBlob).toHaveBeenCalledWith("fresh");
    expect(onItemLoaded).toHaveBeenCalledWith("cached", expect.any(String));
    expect(result.cached).toBeTruthy();
    expect(result.fresh).toBeTruthy();
  });
});
