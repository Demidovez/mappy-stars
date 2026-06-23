import { describe, expect, it } from "vitest";

import { formatCoordinatesInline, formatCoordinatesLabel } from "@/shared/lib/format-coordinates";

describe("formatCoordinatesLabel", () => {
  it("formats northern hemisphere coordinates", () => {
    const result = formatCoordinatesLabel(55.7558, 37.6173);

    expect(result).toContain("N");
    expect(result).toContain("E");
    expect(result).toContain("55.7558");
    expect(result).toContain("37.6173");
  });

  it("formats southern hemisphere coordinates", () => {
    const result = formatCoordinatesLabel(-33.8688, 151.2093);

    expect(result).toContain("S");
    expect(result).toContain("E");
  });

  it("uses two-line format with newline separator", () => {
    const result = formatCoordinatesLabel(0, 0);

    expect(result).toContain("\n");

    const [latLine, lonLine] = result.split("\n");

    expect(latLine).toMatch(/0\.0000/);
    expect(lonLine).toMatch(/0\.0000/);
  });

  it("formats western hemisphere", () => {
    const result = formatCoordinatesLabel(40.7128, -74.006);

    expect(result).toContain("W");
  });
});

describe("formatCoordinatesInline", () => {
  it("formats coordinates on one line", () => {
    expect(formatCoordinatesInline(55.7558, 37.6173)).toBe("55.7558° N, 37.6173° E");
  });
});
