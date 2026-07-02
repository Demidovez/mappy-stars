import { describe, expect, it } from "vitest";

import {
  resolveThumbMaxEdgePx,
  THUMB_MAX_EDGE_PX,
  THUMB_SVG_MAX_EDGE_PX,
} from "@/server/modules/user-images/thumb-generator";

describe("resolveThumbMaxEdgePx", () => {
  it("uses a larger edge for svg thumbs", () => {
    expect(resolveThumbMaxEdgePx("image/svg+xml")).toBe(THUMB_SVG_MAX_EDGE_PX);
    expect(THUMB_SVG_MAX_EDGE_PX).toBe(512);
  });

  it("keeps the default edge for raster images", () => {
    expect(resolveThumbMaxEdgePx("image/jpeg")).toBe(THUMB_MAX_EDGE_PX);
    expect(resolveThumbMaxEdgePx("image/png")).toBe(THUMB_MAX_EDGE_PX);
  });
});
