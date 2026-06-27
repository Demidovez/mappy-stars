import { describe, expect, it, vi } from "vitest";

import { EDITOR_DESKTOP_MIN_WIDTH_PX } from "@/widgets/editor/hooks/useEditorLayoutMode";

describe("useEditorLayoutMode", () => {
  it("uses xl breakpoint constant", () => {
    expect(EDITOR_DESKTOP_MIN_WIDTH_PX).toBe(1280);
  });

  it("subscribes to matchMedia changes", async () => {
    const listeners = new Set<() => void>();

    const mql = {
      matches: false,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    };

    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => mql),
    );

    const { useEditorLayoutMode } = await import("@/widgets/editor/hooks/useEditorLayoutMode");
    const { renderHook, act } = await import("@testing-library/react");
    const { result, unmount } = renderHook(() => useEditorLayoutMode());

    expect(result.current.isMobile).toBe(true);
    expect(result.current.isDesktop).toBe(false);

    mql.matches = true;
    act(() => {
      listeners.forEach((listener) => listener());
    });

    expect(result.current.isDesktop).toBe(true);
    expect(result.current.isMobile).toBe(false);

    unmount();
    vi.unstubAllGlobals();
  });
});
