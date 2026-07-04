import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StarMapLayerIcon } from "@/widgets/editor/icons/StarMapLayerIcon";

describe("StarMapLayerIcon", () => {
  it("uses green disc and white stars by default", () => {
    const { container } = render(<StarMapLayerIcon />);

    expect(container.querySelector("circle")?.getAttribute("fill")).toBe("#00373e");
    expect(container.querySelector("path")?.getAttribute("fill")).toBe("#ffffff");
  });

  it("inverts fills when selected", () => {
    const { container } = render(<StarMapLayerIcon selected />);

    expect(container.querySelector("circle")?.getAttribute("fill")).toBe("#ffffff");
    expect(container.querySelector("path")?.getAttribute("fill")).toBe("#00373e");
  });

  it("uses muted disc and dark stars in dark mode", () => {
    const { container } = render(
      <div className="dark">
        <StarMapLayerIcon />
      </div>,
    );

    const darkGlyph = container.querySelector("g.hidden.dark\\:block");

    expect(darkGlyph?.querySelector("circle")?.getAttribute("fill")).toBe("currentColor");
    expect(darkGlyph?.querySelector("path")?.getAttribute("fill")).toBe("var(--background)");
  });

  it("uses primary stars on muted disc when selected in dark mode", () => {
    const { container } = render(
      <div className="dark">
        <StarMapLayerIcon selected />
      </div>,
    );

    const darkGlyph = container.querySelector("g.hidden.dark\\:block");

    expect(darkGlyph?.querySelector("circle")?.getAttribute("fill")).toBe("currentColor");
    expect(darkGlyph?.querySelector("path")?.getAttribute("fill")).toBe("var(--primary)");
  });
});
