import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearDividerShapeSvgLoadCacheForTests,
  loadDividerShapeSvg,
} from "@/shared/lib/divider-shapes/load-divider-shape-svg";

const mockSvgMarkup = "<svg></svg>";

describe("loadDividerShapeSvg", () => {
  afterEach(() => {
    clearDividerShapeSvgLoadCacheForTests();
    vi.unstubAllGlobals();
  });

  it("deduplicates in-flight and cached builtin svg loads", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockSvgMarkup),
    });

    vi.stubGlobal("fetch", fetchMock);

    const customShape = { builtinId: "floral-scroll-a", kind: "builtin" as const };
    const first = await loadDividerShapeSvg(customShape, null);
    const second = await loadDividerShapeSvg(customShape, null);

    expect(first).toBe(mockSvgMarkup);
    expect(second).toBe(mockSvgMarkup);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/divider-shapes/floral-scroll-a.svg");
  });

  it("retries after a failed builtin load", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(mockSvgMarkup),
      });

    vi.stubGlobal("fetch", fetchMock);

    const customShape = { builtinId: "floral-scroll-a", kind: "builtin" as const };

    expect(await loadDividerShapeSvg(customShape, null)).toBeNull();
    expect(await loadDividerShapeSvg(customShape, null)).toBe(mockSvgMarkup);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
