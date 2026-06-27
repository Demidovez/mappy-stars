import { describe, expect, it } from "vitest";

import {
  computePinchZoomRatio,
  pointerDistance,
  pointerMidpoint,
  zoomAroundViewportPivot,
} from "@/widgets/editor/canvas-stage/utils/touch-gesture-math";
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

  it("zooms around viewport pivot preserving poster point", () => {
    const next = zoomAroundViewportPivot({
      panX: 10,
      panY: 20,
      pivotX: 50,
      pivotY: 50,
      zoom: 1,
      nextZoom: 2,
    });

    expect(next.zoom).toBe(2);
    expect(next.panX).toBe(-30);
    expect(next.panY).toBe(-10);
  });
});

describe("resolveMobilePanelOnSelectionChange", () => {
  it("opens properties when selection becomes non-empty", () => {
    expect(resolveMobilePanelOnSelectionChange(null, 1)).toBe("properties");
    expect(resolveMobilePanelOnSelectionChange("layers", 2)).toBe("properties");
  });

  it("closes properties sheet when selection clears", () => {
    expect(resolveMobilePanelOnSelectionChange("properties", 0)).toBe(null);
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

  it("auto-opens properties when dismissed selection changes", () => {
    expect(
      resolveMobileActivePanel({
        dismissedSelectionKey: "layer-a",
        panelOverride: "dismissed",
        selectedCount: 1,
        selectionKey: "layer-b",
      }),
    ).toBe("properties");
  });

  it("stays closed while dismissed selection is unchanged", () => {
    expect(
      resolveMobileActivePanel({
        dismissedSelectionKey: "layer-a",
        panelOverride: "dismissed",
        selectedCount: 1,
        selectionKey: "layer-a",
      }),
    ).toBe(null);
  });

  it("respects explicit panel overrides", () => {
    expect(
      resolveMobileActivePanel({
        dismissedSelectionKey: null,
        panelOverride: "layers",
        selectedCount: 2,
        selectionKey: "a|b",
      }),
    ).toBe("layers");
  });

  it("auto-opens properties without override when something is selected", () => {
    expect(
      resolveMobileActivePanel({
        dismissedSelectionKey: null,
        panelOverride: null,
        selectedCount: 1,
        selectionKey: "layer-a",
      }),
    ).toBe("properties");
  });
});
