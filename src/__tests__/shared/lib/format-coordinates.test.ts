import { describe, expect, it } from "vitest";

import {
  formatCoordinatesDisplayLines,
  formatCoordinatesInline,
  formatCoordinatesLabel,
} from "@/shared/lib/format-coordinates";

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

  it("formats degrees, minutes, and seconds", () => {
    expect(formatCoordinatesLabel(55.7558, 37.6173, "dms")).toBe("55° 45′ 21″ N\n37° 37′ 02″ E");
  });

  it("formats compact decimal coordinates on one line", () => {
    expect(formatCoordinatesLabel(55.7558, 37.6173, "compact")).toBe("55.7558° N, 37.6173° E");
  });

  it("formats rounded decimal degrees", () => {
    expect(formatCoordinatesLabel(55.7558, 37.6173, "decimal-2")).toBe("55.76° N\n37.62° E");
  });

  it("formats degrees and decimal minutes", () => {
    expect(formatCoordinatesLabel(55.7558, 37.6173, "dm")).toBe("55° 45.348′ N\n37° 37.038′ E");
  });

  it("formats signed decimal degrees", () => {
    expect(formatCoordinatesLabel(55.7558, -37.6173, "signed")).toBe("+55.7558, -37.6173");
  });
});

describe("formatCoordinatesInline", () => {
  it("formats coordinates on one line", () => {
    expect(formatCoordinatesInline(55.7558, 37.6173)).toBe("55.7558° N, 37.6173° E");
  });
});

describe("formatCoordinatesDisplayLines", () => {
  it("puts the location on a separate line by default", () => {
    expect(formatCoordinatesDisplayLines(55.7558, 37.6173, "decimal", "Moscow")).toEqual([
      "Moscow",
      "55.7558° N, 37.6173° E",
    ]);
  });

  it("uses the selected separator before coordinates on one line", () => {
    expect(formatCoordinatesDisplayLines(55.7558, 37.6173, "decimal", "Moscow", "bullet")).toEqual([
      "Moscow · 55.7558° N, 37.6173° E",
    ]);
  });

  it("can hide either the location or coordinates", () => {
    expect(formatCoordinatesDisplayLines(55.7558, 37.6173, "decimal", "Moscow", "bullet", false)).toEqual([
      "55.7558° N, 37.6173° E",
    ]);
    expect(formatCoordinatesDisplayLines(55.7558, 37.6173, "decimal", "Moscow", "bullet", true, false)).toEqual([
      "Moscow",
    ]);
  });
});
