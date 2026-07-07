import { describe, expect, it } from "vitest";

import {
  applyResizeOneAxisLock,
  computeResizePointerDeltas,
  constrainResizeDeltaToOneAxis,
  resolveResizeOneAxisLock,
  updateResizeShiftGestureState,
} from "@/widgets/editor/canvas-stage/utils/resize";
import { type StarMapResizeGesture } from "@/widgets/editor/canvas-stage/utils/types";

function makeGesture(overrides: Partial<StarMapResizeGesture> = {}): StarMapResizeGesture {
  return {
    elementId: "el-1",
    resizeMode: "text",
    rotationDeg: 0,
    startHeight: 100,
    startPointerPoster: { x: 0, y: 0 },
    startWidth: 200,
    ...overrides,
  };
}

describe("constrainResizeDeltaToOneAxis", () => {
  it("keeps width delta when horizontal movement dominates", () => {
    expect(constrainResizeDeltaToOneAxis(40, 10)).toEqual({ dw: 40, dh: 0 });
    expect(constrainResizeDeltaToOneAxis(-30, 5)).toEqual({ dw: -30, dh: 0 });
  });

  it("keeps height delta when vertical movement dominates", () => {
    expect(constrainResizeDeltaToOneAxis(10, 40)).toEqual({ dw: 0, dh: 40 });
    expect(constrainResizeDeltaToOneAxis(5, -30)).toEqual({ dw: 0, dh: -30 });
  });
});

describe("resolveResizeOneAxisLock", () => {
  it("keeps an existing lock for the current Shift segment", () => {
    expect(resolveResizeOneAxisLock("width", 0, 80)).toBe("width");
    expect(resolveResizeOneAxisLock("height", 80, 0)).toBe("height");
  });

  it("waits for a small movement threshold before locking", () => {
    expect(resolveResizeOneAxisLock(undefined, 2, 1)).toBeUndefined();
    expect(resolveResizeOneAxisLock(undefined, 8, 2)).toBe("width");
    expect(resolveResizeOneAxisLock(undefined, 2, 8)).toBe("height");
  });
});

describe("updateResizeShiftGestureState", () => {
  it("clears axis lock when Shift is released so a new direction can be picked", () => {
    const gesture = makeGesture({
      oneAxisIntentOriginPoster: { x: 0, y: 0 },
      oneAxisLock: "width",
      shiftHeldPreviously: true,
      shiftSegment: {
        pointerPoster: { x: 100, y: 0 },
        width: 300,
        height: 100,
      },
    });

    updateResizeShiftGestureState(
      gesture,
      { x: 100, y: 0 },
      { width: 300, height: 100 },
      {
        lockAspect: false,
        shiftHeld: false,
      },
    );

    expect(gesture.oneAxisLock).toBeUndefined();
    expect(gesture.shiftSegment).toBeUndefined();
    expect(gesture.oneAxisIntentOriginPoster).toEqual({ x: 100, y: 0 });
  });

  it("picks a new axis from movement after Shift was released", () => {
    const gesture = makeGesture({
      oneAxisIntentOriginPoster: { x: 100, y: 0 },
      shiftHeldPreviously: false,
    });

    updateResizeShiftGestureState(
      gesture,
      { x: 105, y: 50 },
      { width: 300, height: 100 },
      {
        lockAspect: false,
        shiftHeld: true,
      },
    );

    expect(gesture.oneAxisLock).toBe("height");
    expect(gesture.shiftSegment).toEqual({
      pointerPoster: { x: 105, y: 50 },
      width: 300,
      height: 100,
    });
  });
});

describe("computeResizePointerDeltas", () => {
  it("uses gesture start for free resize", () => {
    expect(computeResizePointerDeltas(makeGesture(), { x: 60, y: 8 }, 0)).toEqual({
      dw: 60,
      dh: 8,
    });
  });

  it("uses shift segment base so width is preserved when height axis is locked", () => {
    const gesture = makeGesture({
      oneAxisLock: "height",
      shiftSegment: {
        pointerPoster: { x: 100, y: 0 },
        width: 300,
        height: 100,
      },
    });

    expect(computeResizePointerDeltas(gesture, { x: 160, y: 40 }, 0)).toEqual({
      dw: 0,
      dh: 40,
      segmentStart: { width: 300, height: 100 },
    });
  });
});

describe("applyResizeOneAxisLock", () => {
  it("zeros poster-space movement on the locked axis", () => {
    expect(applyResizeOneAxisLock(40, 12, "width")).toEqual({ dpx: 40, dpy: 0 });
    expect(applyResizeOneAxisLock(12, 40, "height")).toEqual({ dpx: 0, dpy: 40 });
    expect(applyResizeOneAxisLock(40, 12, undefined)).toEqual({ dpx: 0, dpy: 0 });
  });
});
