import { describe, expect, it } from "vitest";

import { nextDuplicateElementName } from "@/entities/project/editor/duplicate-layer-name";

describe("nextDuplicateElementName", () => {
  it("appends ' (2)' to a plain name", () => {
    expect(nextDuplicateElementName("Layer")).toBe("Layer (2)");
  });

  it("increments an existing counter", () => {
    expect(nextDuplicateElementName("Layer (2)")).toBe("Layer (3)");
  });

  it("increments multi-digit counters", () => {
    expect(nextDuplicateElementName("Layer (10)")).toBe("Layer (11)");
  });

  it("collapses extra whitespace before the counter", () => {
    expect(nextDuplicateElementName("Layer   (2)")).toBe("Layer (3)");
  });

  it("treats non-numeric parentheses as part of the name", () => {
    expect(nextDuplicateElementName("Layer (final)")).toBe("Layer (final) (2)");
  });

  it("does not treat trailing digits without parentheses as a counter", () => {
    expect(nextDuplicateElementName("Layer 2")).toBe("Layer 2 (2)");
  });

  it("falls back to appending ' (2)' when the counter overflows to Infinity", () => {
    const huge = `Layer (${"9".repeat(400)})`;

    expect(nextDuplicateElementName(huge)).toBe(`${huge} (2)`);
  });
});
