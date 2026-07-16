import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearStarMapFrameSvgLoadCacheForTests,
  loadStarMapFrameSvg,
} from "@/shared/lib/star-map-frame/load-star-map-frame-svg";

const mockSvgMarkup = "<svg></svg>";

describe("loadStarMapFrameSvg", () => {
  afterEach(() => {
    clearStarMapFrameSvgLoadCacheForTests();
    vi.unstubAllGlobals();
  });

  it("deduplicates concurrent in-flight loads of the same file", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockSvgMarkup),
    });

    vi.stubGlobal("fetch", fetchMock);

    const first = loadStarMapFrameSvg("frame-map-1.svg");
    const second = loadStarMapFrameSvg("frame-map-1.svg");

    expect(second).toBe(first);
    expect(await first).toBe(mockSvgMarkup);
    expect(await second).toBe(mockSvgMarkup);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/star-map-frames/frame-map-1.svg");
  });

  it("serves later loads from the cache", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockSvgMarkup),
    });

    vi.stubGlobal("fetch", fetchMock);

    expect(await loadStarMapFrameSvg("frame-map-2.svg")).toBe(mockSvgMarkup);
    expect(await loadStarMapFrameSvg("frame-map-2.svg")).toBe(mockSvgMarkup);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns null for a failed load and retries on the next call", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(mockSvgMarkup),
      });

    vi.stubGlobal("fetch", fetchMock);

    expect(await loadStarMapFrameSvg("frame-map-1.svg")).toBeNull();
    expect(await loadStarMapFrameSvg("frame-map-1.svg")).toBe(mockSvgMarkup);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
