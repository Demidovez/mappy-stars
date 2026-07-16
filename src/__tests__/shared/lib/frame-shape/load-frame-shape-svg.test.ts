import { afterEach, describe, expect, it, vi } from "vitest";

import { clearFrameShapeSvgLoadCacheForTests, loadFrameShapeSvg } from "@/shared/lib/frame-shape/load-frame-shape-svg";

const mockSvgMarkup = "<svg></svg>";
const frameOneFileName = "frame-1.svg";

describe("loadFrameShapeSvg", () => {
  afterEach(() => {
    clearFrameShapeSvgLoadCacheForTests();
    vi.unstubAllGlobals();
  });

  it("deduplicates concurrent in-flight loads of the same file", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockSvgMarkup),
    });

    vi.stubGlobal("fetch", fetchMock);

    const first = loadFrameShapeSvg(frameOneFileName);
    const second = loadFrameShapeSvg(frameOneFileName);

    expect(second).toBe(first);
    expect(await first).toBe(mockSvgMarkup);
    expect(await second).toBe(mockSvgMarkup);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/frame-shapes/frame-1.svg");
  });

  it("serves later loads from the cache", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockSvgMarkup),
    });

    vi.stubGlobal("fetch", fetchMock);

    expect(await loadFrameShapeSvg("frame-2.svg")).toBe(mockSvgMarkup);
    expect(await loadFrameShapeSvg("frame-2.svg")).toBe(mockSvgMarkup);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("caches per file name", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockSvgMarkup),
    });

    vi.stubGlobal("fetch", fetchMock);

    await loadFrameShapeSvg(frameOneFileName);
    await loadFrameShapeSvg("frame-2.svg");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/frame-shapes/frame-1.svg");
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/frame-shapes/frame-2.svg");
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

    expect(await loadFrameShapeSvg(frameOneFileName)).toBeNull();
    expect(await loadFrameShapeSvg(frameOneFileName)).toBe(mockSvgMarkup);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
