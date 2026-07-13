import { describe, expect, it } from "vitest";

import {
  componentsToDecimal,
  decimalToComponents,
  parseDecimalCoordinateInput,
} from "@/shared/lib/coordinate-input-format";

describe("coordinate input format conversion", () => {
  it("round-trips decimal coordinates through DMS components", () => {
    const lat = -36.8166667;
    const components = decimalToComponents(lat, "lat");
    const restored = componentsToDecimal(components, "lat");

    expect(restored).toBeCloseTo(lat, 6);
  });

  it("builds signed latitude from DMS components and hemisphere", () => {
    expect(
      componentsToDecimal(
        {
          degrees: 36,
          minutes: 49,
          seconds: 0,
          hemisphere: "S",
        },
        "lat",
      ),
    ).toBeCloseTo(-36.8166667, 6);
  });

  it("parses decimal input with comma separator", () => {
    expect(parseDecimalCoordinateInput("-36,8164249")).toBe(-36.8164249);
  });

  it("rejects invalid DMS ranges", () => {
    expect(
      componentsToDecimal(
        {
          degrees: 90,
          minutes: 1,
          seconds: 0,
          hemisphere: "N",
        },
        "lat",
      ),
    ).toBeNull();
  });
});
