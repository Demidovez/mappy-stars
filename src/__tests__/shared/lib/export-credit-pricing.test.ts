import { describe, expect, it } from "vitest";

import {
  calculateExportCreditCost,
  CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON,
  DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON,
  EXPORT_BASE_CREDIT_COST,
  getExportBaseCreditCost,
  getExportFormatAddon,
  getExportPosterSizeAddon,
  isPosterSizePresetId,
  normalizePosterSizePresetId,
  projectUsesCanvasFrameNineSlice,
  projectUsesDividerCustomShape,
} from "@/shared/lib/export-credit-pricing";

describe("export-credit-pricing", () => {
  it("returns poster size addons", () => {
    expect(getExportPosterSizeAddon("a4")).toBe(0);
    expect(getExportPosterSizeAddon("a3")).toBe(10);
    expect(getExportPosterSizeAddon("custom")).toBe(50);
  });

  it("returns format addons", () => {
    expect(getExportFormatAddon("png")).toBe(0);
    expect(getExportFormatAddon("pdf")).toBe(30);
  });

  it("returns base credit cost with size addon", () => {
    expect(getExportBaseCreditCost("a4")).toBe(200);
    expect(getExportBaseCreditCost("a3")).toBe(210);
    expect(getExportBaseCreditCost("custom")).toBe(250);
    expect(getExportBaseCreditCost("a4", true)).toBe(200 + DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON);
  });

  it("adds custom shape divider addon when project uses it", () => {
    const elements = [{ type: "divider", config: { type: "custom-shape" } }];

    expect(projectUsesDividerCustomShape(elements)).toBe(true);
    expect(calculateExportCreditCost({ format: "png", posterSizePresetId: "a4", usesDividerCustomShape: true })).toBe(
      EXPORT_BASE_CREDIT_COST + DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON,
    );
  });

  it("adds custom canvas frame addon when project uses nine-slice", () => {
    const elements = [{ type: "canvas-frame", config: { type: "nine-slice" } }];

    expect(projectUsesCanvasFrameNineSlice(elements)).toBe(true);
    expect(calculateExportCreditCost({ format: "png", posterSizePresetId: "a4", usesCanvasFrameNineSlice: true })).toBe(
      EXPORT_BASE_CREDIT_COST + CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON,
    );
  });

  it("stacks divider and canvas frame premium addons", () => {
    expect(getExportBaseCreditCost("a4", true, true)).toBe(
      EXPORT_BASE_CREDIT_COST + DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON + CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON,
    );
  });

  it("calculates total export cost for all format × size combinations", () => {
    const sizes = ["a5", "a4", "a3", "a2", "a1", "a0", "custom"] as const;
    const sizeAddons = { a5: 0, a4: 0, a3: 10, a2: 20, a1: 30, a0: 40, custom: 50 };

    for (const size of sizes) {
      const base = EXPORT_BASE_CREDIT_COST + sizeAddons[size];

      expect(calculateExportCreditCost({ format: "png", posterSizePresetId: size })).toBe(base);
      expect(calculateExportCreditCost({ format: "pdf", posterSizePresetId: size })).toBe(base + 30);
    }
  });

  it("normalizes poster size preset id", () => {
    expect(normalizePosterSizePresetId("a3")).toBe("a3");
    expect(normalizePosterSizePresetId("invalid")).toBe("a4");
    expect(normalizePosterSizePresetId(undefined, "custom")).toBe("custom");
  });

  it("checks poster size preset id", () => {
    expect(isPosterSizePresetId("a4")).toBe(true);
    expect(isPosterSizePresetId("custom")).toBe(true);
    expect(isPosterSizePresetId("a4-portrait")).toBe(false);
  });
});
