import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useExclusiveLayerRowMenu } from "@/widgets/editor/element-tree/hooks/useExclusiveLayerRowMenu";

describe("useExclusiveLayerRowMenu", () => {
  it("allows only one menu to stay open at a time", () => {
    const { result } = renderHook(() => useExclusiveLayerRowMenu());

    act(() => {
      result.current.createOpenChangeHandler("layer-a", "dropdown")(true);
    });

    expect(result.current.isMenuOpen("layer-a", "dropdown")).toBe(true);
    expect(result.current.isMenuOpen("layer-b", "dropdown")).toBe(false);

    act(() => {
      result.current.createOpenChangeHandler("layer-b", "context")(true);
    });

    expect(result.current.isMenuOpen("layer-a", "dropdown")).toBe(false);
    expect(result.current.isMenuOpen("layer-b", "context")).toBe(true);
  });

  it("ignores stale close events from a previously open menu", () => {
    const { result } = renderHook(() => useExclusiveLayerRowMenu());

    act(() => {
      result.current.createOpenChangeHandler("layer-a", "dropdown")(true);
      result.current.createOpenChangeHandler("layer-b", "dropdown")(true);
      result.current.createOpenChangeHandler("layer-a", "dropdown")(false);
    });

    expect(result.current.isMenuOpen("layer-b", "dropdown")).toBe(true);
  });
});
