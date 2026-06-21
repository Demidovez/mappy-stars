import { describe, expect, it } from "vitest";

import { bakeStarMapSkeleton } from "@/shared/lib/star-map-bake";

describe("bakeStarMapSkeleton", () => {
  it("returns the original markup for non-SVG input", () => {
    const result = bakeStarMapSkeleton("<div>not svg</div>", {});

    expect(result).toBe("<div>not svg</div>");
  });

  it("bakes a minimal SVG with background role", () => {
    const input = `<svg xmlns="http://www.w3.org/2000/svg">
      <rect data-role="background" width="100" height="100"/>
    </svg>`;

    const result = bakeStarMapSkeleton(input, { backgroundColor: "#ff0000" });

    expect(result).toContain('fill="#ff0000"');
    expect(result).not.toContain("stroke=");
  });

  it("bakes a minimal SVG with star-point role", () => {
    const input = `<svg xmlns="http://www.w3.org/2000/svg">
      <circle data-role="star-point" cx="50" cy="50" r="2"/>
    </svg>`;

    const result = bakeStarMapSkeleton(input, { starColor: "#ff0000" });

    expect(result).toContain('fill="#ff0000"');
  });

  it("applies layer visibility for stars", () => {
    const input = `<svg xmlns="http://www.w3.org/2000/svg">
      <g id="stars"><circle cx="50" cy="50" r="2"/></g>
    </svg>`;

    const result = bakeStarMapSkeleton(input, { showStars: false });

    expect(result).toContain('visibility="hidden"');
  });
});
