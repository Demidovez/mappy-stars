import { describe, expect, it } from "vitest";

import { computePortaledListPosition } from "@/widgets/header/HeaderLocaleMenu";

const triggerRect = {
  top: 200,
  left: 100,
  right: 160,
  bottom: 232,
  width: 60,
  height: 32,
  x: 100,
  y: 200,
  toJSON: () => ({}),
} as DOMRect;

describe("computePortaledListPosition", () => {
  it("right-aligns upward menus with the trigger", () => {
    expect(computePortaledListPosition(triggerRect, "up", "right")).toEqual({
      top: 192,
      left: 160,
      transform: "translate(-100%, -100%)",
    });
  });

  it("keeps left-aligned upward menus anchored to the trigger left edge", () => {
    expect(computePortaledListPosition(triggerRect, "up", "left")).toEqual({
      top: 192,
      left: 100,
      transform: "translateY(-100%)",
    });
  });
});
