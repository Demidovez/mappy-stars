import { describe, expect, it } from "vitest";

import { coerceCanvasFrameElement, createElement } from "@/entities/project/editor/defaults";

const CANVAS_FRAME_TYPE = "canvas-frame" as const;

describe(`createElement ${CANVAS_FRAME_TYPE}`, () => {
  it("includes borderRadiusUnit percent in the default config", () => {
    const element = createElement(CANVAS_FRAME_TYPE, 0);

    expect(element.type).toBe(CANVAS_FRAME_TYPE);

    if (element.type !== CANVAS_FRAME_TYPE) {
      return;
    }

    expect(element.config).toMatchObject({
      borderRadius: 0,
      borderRadiusUnit: "percent",
      type: "solid",
    });
  });

  it("matches coerceCanvasFrameElement borderRadiusUnit for new line frames", () => {
    const created = createElement(CANVAS_FRAME_TYPE, 0);

    if (created.type !== CANVAS_FRAME_TYPE) {
      return;
    }

    const coerced = coerceCanvasFrameElement(created);

    expect(coerced.config.borderRadiusUnit).toBe("percent");
    expect(coerced.config).toEqual(created.config);
  });
});
