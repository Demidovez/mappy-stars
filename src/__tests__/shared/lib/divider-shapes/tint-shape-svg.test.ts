import { describe, expect, it } from "vitest";

import { assertDividerShapeSvgSafe, tintDividerShapeSvg } from "@/shared/lib/divider-shapes/tint-shape-svg";

describe("tintDividerShapeSvg", () => {
  it("replaces fill and stroke with the given color", () => {
    const svg = '<svg><path fill="#000000" stroke="#111111" /></svg>';
    const tinted = tintDividerShapeSvg(svg, "#ff5500", 100);

    expect(tinted).toContain('fill="#ff5500"');
    expect(tinted).toContain('stroke="#ff5500"');
    expect(tinted).toContain('opacity="1"');
  });

  it("preserves fill=none and stroke=none", () => {
    const svg = '<svg><path fill="none" stroke="none" /></svg>';
    const tinted = tintDividerShapeSvg(svg, "#ff5500", 50);

    expect(tinted).toContain('fill="none"');
    expect(tinted).toContain('stroke="none"');
    expect(tinted).toContain('opacity="0.5"');
  });

  it("rejects unsafe svg content", () => {
    expect(() => assertDividerShapeSvgSafe("<svg><script>alert(1)</script></svg>")).toThrow("Unsafe SVG content");
  });
});
