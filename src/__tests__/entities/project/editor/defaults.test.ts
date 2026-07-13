import { describe, expect, it } from "vitest";

import {
  coerceCanvasFrameElement,
  createElement,
  defaultElementColorForPosterBackground,
} from "@/entities/project/editor/defaults";

type ColoredElementType = "canvas-frame" | "coordinates" | "date" | "divider" | "text";
type TextElementType = "coordinates" | "date" | "text";

function newElementColor(type: ColoredElementType, posterBackground: string): string {
  const element = createElement(type, 0, posterBackground);

  if (!("color" in element.config)) {
    throw new Error(`Expected ${type} to have a color configuration.`);
  }

  return element.config.color;
}

function newTextElementFontSize(type: TextElementType, posterHeight: number): number {
  const element = createElement(type, 0, undefined, undefined, posterHeight);

  if (!("fontSize" in element.config)) {
    throw new Error(`Expected ${type} to have a font-size configuration.`);
  }

  return element.config.fontSize;
}

function newTextElementDimensions(type: TextElementType, posterWidth: number, posterHeight: number) {
  const element = createElement(type, 0, undefined, posterWidth, posterHeight);

  return { height: element.height, width: element.width };
}

describe("defaultElementColorForPosterBackground", () => {
  it.each([
    ["#ffffff", "#000000"],
    ["#000000", "#ffffff"],
    ["#2365a8", "#000000"],
  ])("uses %s poster background to return %s", (posterBackground, expectedColor) => {
    expect(defaultElementColorForPosterBackground(posterBackground)).toBe(expectedColor);
  });
});

describe("createElement", () => {
  it("uses the poster foreground color for new colored elements", () => {
    const posterBackground = "#000000";
    const expectedColor = "#ffffff";

    const colors = [
      newElementColor("date", posterBackground),
      newElementColor("divider", posterBackground),
      newElementColor("canvas-frame", posterBackground),
      newElementColor("coordinates", posterBackground),
      newElementColor("text", posterBackground),
    ];

    expect(colors).toEqual(Array(5).fill(expectedColor));
  });

  it("uses 3% of the poster height for new text elements", () => {
    const posterHeight = 1000;

    const fontSizes = [
      newTextElementFontSize("date", posterHeight),
      newTextElementFontSize("coordinates", posterHeight),
      newTextElementFontSize("text", posterHeight),
    ];

    expect(fontSizes).toEqual([30, 30, 30]);
  });

  it("sizes new text element boxes to fit their default content", () => {
    const posterWidth = 1000;
    const posterHeight = 1000;

    expect(newTextElementDimensions("date", posterWidth, posterHeight)).toEqual({ height: 52, width: 448 });
    expect(newTextElementDimensions("coordinates", posterWidth, posterHeight)).toEqual({ height: 88, width: 214 });
    expect(newTextElementDimensions("text", posterWidth, posterHeight)).toEqual({ height: 52, width: 466 });
  });

  it("initializes coordinates without a location description", () => {
    const element = createElement("coordinates", 0);

    if (element.type !== "coordinates") {
      throw new Error("Expected coordinates element.");
    }

    expect(element.config.locationDescription).toBe("");
    expect(element.config.format).toBe("decimal");
  });
});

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
