import { describe, expect, it } from "vitest";

import { isUsablePreviewSvgMarkup } from "@/shared/lib/google-fonts/preview-svg-usability";

describe("preview-svg-usability", () => {
  it("accepts normal outlined preview svgs", () => {
    expect(isUsablePreviewSvgMarkup('<svg viewBox="0 0 40 16"><path d="M1 10L5 12L9 8Z"/></svg>')).toBe(true);
  });

  it("rejects empty, tiny, and tofu-box preview svgs", () => {
    expect(isUsablePreviewSvgMarkup('<svg viewBox="0 0 4 4"><path d=""/></svg>')).toBe(false);
    expect(isUsablePreviewSvgMarkup('<svg viewBox="0 0 4 4"><path d="M1 10L5 12L9 8Z"/></svg>')).toBe(false);
    expect(
      isUsablePreviewSvgMarkup('<svg viewBox="0 0 200 16"><path d="M16 16L16 16ZM32 16L32 16ZM48 16L48 16Z"/></svg>'),
    ).toBe(false);
  });

  it("accepts preview svgs with long path data", () => {
    expect(isUsablePreviewSvgMarkup(`<svg viewBox="0 0 40 16"><path d="${"M0 0L1 1".repeat(5_000)}"/></svg>`)).toBe(
      true,
    );
  });
});
