import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type ProjectRow } from "@/server/db/types";
import { assertExportableDimensions } from "@/server/modules/export/artifact-generator";

function projectWith(width: number, height: number): ProjectRow {
  return { config: { width, height } } as unknown as ProjectRow;
}

describe("assertExportableDimensions", () => {
  beforeEach(() => {
    vi.stubEnv("EXPORT_MAX_WIDTH", "16000");
    vi.stubEnv("EXPORT_MAX_HEIGHT", "16000");
    vi.stubEnv("EXPORT_MAX_AREA_PX", "200000000");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("allows the largest supported format (ISO A0 @ 300 DPI ≈ 9932×14043)", () => {
    expect(() => assertExportableDimensions(projectWith(9932, 14043))).not.toThrow();
  });

  it("rejects a poster wider than the per-edge cap", () => {
    expect(() => assertExportableDimensions(projectWith(16001, 100))).toThrow();
  });

  it("rejects a poster taller than the per-edge cap", () => {
    expect(() => assertExportableDimensions(projectWith(100, 16001))).toThrow();
  });

  it("rejects an oversized total area even when both edges are within the cap", () => {
    // 15000×15000 = 225M px > 200M area cap, yet each edge stays under 16000.
    expect(() => assertExportableDimensions(projectWith(15000, 15000))).toThrow();
  });

  it("allows a large poster within both the edge and area caps", () => {
    // 16000×12000 = 192M px, at the edge cap and under the area cap.
    expect(() => assertExportableDimensions(projectWith(16000, 12000))).not.toThrow();
  });
});
