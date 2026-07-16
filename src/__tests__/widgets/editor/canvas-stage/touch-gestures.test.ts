import { describe, expect, it } from "vitest";

import {
  computePinchZoomRatio,
  pointerDistance,
  pointerMidpoint,
} from "@/widgets/editor/canvas-stage/utils/touch-gesture-math";
import { resolveLayerRowHeightPx } from "@/widgets/editor/element-tree/layer-row-metrics";
import {
  buildMobileSelectionKey,
  resolveMobileActivePanel,
  resolveMobilePanelOnSelectionChange,
} from "@/widgets/editor/layout/editor-layout-types";

describe("touch-gesture-math", () => {
  it("computes pointer distance and midpoint", () => {
    expect(pointerDistance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(pointerMidpoint({ x: 0, y: 0 }, { x: 4, y: 8 })).toEqual({ x: 2, y: 4 });
  });

  it("computes pinch zoom ratio from distances", () => {
    expect(computePinchZoomRatio(100, 200)).toBe(2);
    expect(computePinchZoomRatio(0, 100)).toBe(1);
  });
});

describe("resolveMobilePanelOnSelectionChange", () => {
  it("keeps the current panel when selection changes", () => {
    expect(resolveMobilePanelOnSelectionChange(null, 1)).toBe(null);
    expect(resolveMobilePanelOnSelectionChange("layers", 2)).toBe("layers");
    expect(resolveMobilePanelOnSelectionChange("properties", 1)).toBe("properties");
  });

  it("keeps properties open when selection clears (canvas settings)", () => {
    expect(resolveMobilePanelOnSelectionChange("properties", 0)).toBe("properties");
  });

  it("keeps other panels when selection clears", () => {
    expect(resolveMobilePanelOnSelectionChange("layers", 0)).toBe("layers");
    expect(resolveMobilePanelOnSelectionChange("add", 0)).toBe("add");
  });
});

describe("resolveMobileActivePanel", () => {
  it("builds order-independent selection keys", () => {
    expect(buildMobileSelectionKey(["b", "a"])).toBe("a|b");
    expect(buildMobileSelectionKey([])).toBe("");
  });

  it("stays on canvas when override is null even with a selection", () => {
    expect(resolveMobileActivePanel(null)).toBe(null);
  });

  it("respects explicit panel overrides", () => {
    expect(resolveMobileActivePanel("layers")).toBe("layers");
    expect(resolveMobileActivePanel("add")).toBe("add");
    expect(resolveMobileActivePanel("properties")).toBe("properties");
  });
});

describe("resolveLayerRowHeightPx", () => {
  it("uses the taller touch row when the drag handle is shown", () => {
    expect(resolveLayerRowHeightPx(false)).toBe(38);
    expect(resolveLayerRowHeightPx(true)).toBe(44);
  });
});
