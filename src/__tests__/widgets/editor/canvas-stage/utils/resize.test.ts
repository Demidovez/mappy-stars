import { describe, expect, it } from "vitest";

import { DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-type";
import { computeResizePatch } from "@/widgets/editor/canvas-stage/utils/resize";

import type { CoordinatesElement, DateElement, DividerElement, TextElement } from "@/entities/project";
import type { StarMapResizeGesture } from "@/widgets/editor/canvas-stage/utils/types";

function createDividerElement(overrides: Partial<DividerElement> = {}): DividerElement {
  return {
    id: "divider-1",
    type: "divider",
    name: "Divider",
    layerOrder: 0,
    x: 100,
    y: 200,
    width: 200,
    height: 100,
    rotation: 0,
    locked: false,
    visible: true,
    config: {
      type: "custom-shape",
      color: "#000000",
      opacity: 100,
      customShape: { kind: "user", userImageId: "test-shape", aspectRatio: 2 },
      pattern: { ...DEFAULT_DIVIDER_PATTERN },
    },
    ...overrides,
  };
}

function createDividerGesture(overrides: Partial<StarMapResizeGesture> = {}): StarMapResizeGesture {
  return {
    elementId: "divider-1",
    resizeMode: "divider",
    rotationDeg: 0,
    startWidth: 200,
    startHeight: 100,
    startPointerPoster: { x: 300, y: 300 },
    imageAnchorPosterX: 100,
    imageAnchorPosterY: 200,
    ...overrides,
  };
}

function createTextElement(overrides: Partial<TextElement> = {}): TextElement {
  return {
    id: "text-1",
    type: "text",
    name: "Text",
    layerOrder: 0,
    x: 100,
    y: 200,
    width: 200,
    height: 80,
    rotation: 0,
    locked: false,
    visible: true,
    config: {
      text: "Hello",
      color: "#ffffff",
      fontFamily: "Inter",
      fontSize: 32,
      align: "center",
    },
    ...overrides,
  };
}

function createTextGesture(overrides: Partial<StarMapResizeGesture> = {}): StarMapResizeGesture {
  return {
    elementId: "text-1",
    resizeMode: "text",
    rotationDeg: 0,
    startWidth: 200,
    startHeight: 80,
    startPointerPoster: { x: 300, y: 280 },
    imageAnchorPosterX: 100,
    imageAnchorPosterY: 200,
    ...overrides,
  };
}

describe("computeResizePatch divider custom-shape", () => {
  it("anchors from the top-left when aspect lock is off", () => {
    const element = createDividerElement();
    const gesture = createDividerGesture();

    const patch = computeResizePatch(element, gesture, {
      dw: 100,
      dh: 40,
      lockAspect: false,
      maxDim: 10_000,
      minSide: 8,
    });

    expect(patch).toEqual({
      x: 100,
      y: 200,
      width: 270,
      height: 135,
    });
  });

  it("keeps the center fixed when aspect lock is enabled", () => {
    const element = createDividerElement();
    const gesture = createDividerGesture();

    const patch = computeResizePatch(element, gesture, {
      dw: 100,
      dh: 40,
      lockAspect: true,
      maxDim: 10_000,
      minSide: 8,
    });

    expect(patch).toEqual({
      x: 65,
      y: 182.5,
      width: 270,
      height: 135,
    });
  });
});

describe("computeResizePatch text", () => {
  it("resizes only the container from the top-left anchor", () => {
    const element = createTextElement();
    const gesture = createTextGesture();

    const patch = computeResizePatch(element, gesture, {
      dw: 100,
      dh: 40,
      lockAspect: false,
      maxDim: 10_000,
      minSide: 24,
    });

    expect(patch).toEqual({
      x: 100,
      y: 200,
      width: 300,
      height: 120,
    });
    expect(patch).not.toHaveProperty("config");
  });

  it("keeps the center fixed when aspect lock is enabled", () => {
    const element = createTextElement();
    const gesture = createTextGesture();

    const patch = computeResizePatch(element, gesture, {
      dw: 100,
      dh: 40,
      lockAspect: true,
      maxDim: 10_000,
      minSide: 24,
    });

    expect(patch).toEqual({
      x: 65,
      y: 186,
      width: 270,
      height: 108,
    });
    expect(patch).not.toHaveProperty("config");
  });
});

describe.each([
  {
    label: "date",
    createElement: (): DateElement => ({
      id: "date-1",
      type: "date",
      name: "Date",
      layerOrder: 0,
      x: 100,
      y: 200,
      width: 200,
      height: 80,
      rotation: 0,
      locked: false,
      visible: true,
      config: {
        date: "2026-07-04",
        format: "long",
        color: "#ffffff",
        fontFamily: "Georgia",
        fontSize: 34,
        fontWeight: 600,
      },
    }),
    createGesture: (): StarMapResizeGesture => ({
      elementId: "date-1",
      resizeMode: "date",
      rotationDeg: 0,
      startWidth: 200,
      startHeight: 80,
      startPointerPoster: { x: 300, y: 280 },
      imageAnchorPosterX: 100,
      imageAnchorPosterY: 200,
    }),
  },
  {
    label: "coordinates",
    createElement: (): CoordinatesElement => ({
      id: "coordinates-1",
      type: "coordinates",
      name: "Coordinates",
      layerOrder: 0,
      x: 100,
      y: 200,
      width: 200,
      height: 80,
      rotation: 0,
      locked: false,
      visible: true,
      config: {
        lat: 55.7558,
        lon: 37.6173,
        color: "#ffffff",
        fontFamily: "Inter",
        fontSize: 28,
        align: "center",
      },
    }),
    createGesture: (): StarMapResizeGesture => ({
      elementId: "coordinates-1",
      resizeMode: "coordinates",
      rotationDeg: 0,
      startWidth: 200,
      startHeight: 80,
      startPointerPoster: { x: 300, y: 280 },
      imageAnchorPosterX: 100,
      imageAnchorPosterY: 200,
    }),
  },
])("$label", ({ createElement, createGesture }) => {
  it("resizes only the container from the top-left anchor", () => {
    const patch = computeResizePatch(createElement(), createGesture(), {
      dw: 100,
      dh: 40,
      lockAspect: false,
      maxDim: 10_000,
      minSide: 24,
    });

    expect(patch).toEqual({
      x: 100,
      y: 200,
      width: 300,
      height: 120,
    });
    expect(patch).not.toHaveProperty("config");
  });
});
