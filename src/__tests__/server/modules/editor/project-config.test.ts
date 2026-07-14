import { describe, expect, it } from "vitest";

import { createBlankProjectConfig, createDefaultProjectConfig } from "@/server/modules/editor/project-config";

describe("project-config create variants", () => {
  it("createBlankProjectConfig seeds an empty poster canvas", () => {
    const config = createBlankProjectConfig();

    expect(config.elements).toEqual([]);
    expect(config.posterSizePresetId).toBe("a3");
    expect(config.width).toBeGreaterThan(0);
    expect(config.height).toBeGreaterThan(0);
    expect(config.background.color).toBe("#ffffff");
  });

  it("createDefaultProjectConfig seeds starter elements", () => {
    const config = createDefaultProjectConfig();

    expect(config.elements.length).toBeGreaterThan(0);
  });
});
