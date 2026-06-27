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
});
