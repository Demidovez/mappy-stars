import { describe, expect, it } from "vitest";

import {
  resolveTextStartBaselineY,
  resolveTextVerticalOffsetPx,
  textVerticalAlignToFlexJustify,
} from "@/shared/lib/text-typography";

describe("text vertical alignment helpers", () => {
  it("keeps top-aligned text at the box top", () => {
    expect(resolveTextVerticalOffsetPx("top", 120, 2, 32, 1.2)).toBe(0);
    expect(resolveTextStartBaselineY(100, 120, 32, 2, 1.2, "top")).toBe(132);
  });

  it("centers multi-line text vertically", () => {
    const offset = resolveTextVerticalOffsetPx("middle", 120, 2, 32, 1.2);

    expect(offset).toBeCloseTo(21.6, 5);
    expect(resolveTextStartBaselineY(100, 120, 32, 2, 1.2, "middle")).toBeCloseTo(153.6, 5);
  });

  it("pins bottom-aligned text to the box bottom", () => {
    const offset = resolveTextVerticalOffsetPx("bottom", 120, 2, 32, 1.2);

    expect(offset).toBeCloseTo(43.2, 5);
    expect(resolveTextStartBaselineY(100, 120, 32, 2, 1.2, "bottom")).toBeCloseTo(175.2, 5);
  });

  it("maps vertical alignment to flex justify values", () => {
    expect(textVerticalAlignToFlexJustify("top")).toBe("flex-start");
    expect(textVerticalAlignToFlexJustify("middle")).toBe("center");
    expect(textVerticalAlignToFlexJustify("bottom")).toBe("flex-end");
    expect(textVerticalAlignToFlexJustify(undefined)).toBe("flex-start");
  });
});
