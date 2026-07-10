import { describe, expect, it } from "vitest";

import { type FrameDefinition, normalizeFrame, type PartAsset, type PlanLayer } from "@/shared/lib/frame-engine";

function req<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new Error("expected a value");
  }

  return value;
}

function part(id: string, width = 100, height = 100): PartAsset {
  return { id, source: { kind: "inline", svg: "<svg/>" }, size: { width, height } };
}

function baseDef(overrides: Partial<FrameDefinition> = {}): FrameDefinition {
  return {
    id: "t",
    parts: { corner: part("corner"), edge: part("edge", 40, 20) },
    layers: [{ corners: { template: { partId: "corner" } }, edges: { all: { partId: "edge" } } }],
    ...overrides,
  };
}

function firstLayer(def: FrameDefinition): PlanLayer {
  return req(normalizeFrame(def).layers[0]);
}

describe("normalizeFrame", () => {
  it("expands a corner template into four mirror-derived corners", () => {
    const corners = firstLayer(baseDef()).anchors.filter((a) => a.role === "corner");

    expect(corners.map((c) => c.cornerId)).toEqual(["tl", "tr", "br", "bl"]);
    expect(req(corners.find((c) => c.cornerId === "tl")).flip).toEqual({ x: false, y: false });
    expect(req(corners.find((c) => c.cornerId === "tr")).flip).toEqual({ x: true, y: false });
    expect(req(corners.find((c) => c.cornerId === "br")).flip).toEqual({ x: true, y: true });
    expect(req(corners.find((c) => c.cornerId === "bl")).flip).toEqual({ x: false, y: true });
  });

  it("disables a corner via a null override", () => {
    const layer = firstLayer(
      baseDef({ layers: [{ corners: { template: { partId: "corner" }, overrides: { br: null } } }] }),
    );

    expect(layer.anchors.map((a) => a.cornerId)).toEqual(["tl", "tr", "bl"]);
  });

  it("uses an explicit corner override verbatim without auto-mirroring", () => {
    const layer = firstLayer(
      baseDef({
        layers: [
          {
            corners: {
              template: { partId: "corner" },
              overrides: { tr: { partId: "corner", flip: { x: false, y: false }, rotation: 90 } },
            },
          },
        ],
      }),
    );

    const tr = req(layer.anchors.find((a) => a.cornerId === "tr"));

    expect(tr.flip).toEqual({ x: false, y: false });
    expect(tr.rotation).toBe(90);
  });

  it("expands edges.all into four tracks and disables a side with null", () => {
    expect(firstLayer(baseDef()).tracks.map((t) => t.side)).toEqual(["top", "right", "bottom", "left"]);

    const noTop = firstLayer(baseDef({ layers: [{ edges: { all: { partId: "edge" }, top: null } }] }));

    expect(noTop.tracks.map((t) => t.side)).toEqual(["right", "bottom", "left"]);
  });

  it("defaults thickness, margin and paint", () => {
    const plan = normalizeFrame(baseDef());

    expect(plan.thickness).toBe("auto");
    expect(plan.margin).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    expect(plan.paint).toEqual({});
  });
});
