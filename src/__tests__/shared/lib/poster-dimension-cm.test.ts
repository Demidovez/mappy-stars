import { describe, expect, it, vi } from "vitest";

import {
  cmInputNumberFromPx,
  elementCenterOffsetXFromPoster,
  elementCenterOffsetYFromPoster,
  elementLeftFromCenterOffsetX,
  elementTopFromCenterOffsetY,
  fontSizePxFromCm,
  handlePosterRoundedPxArrowKey,
  layoutPxFromCm,
  parseCmNumberInput,
  posterCmToPx,
  posterPxToCm,
} from "@/shared/lib/poster-dimension-cm";

describe("posterPxToCm", () => {
  it("converts pixels to cm", () => {
    // POSTER_PX_PER_CM = 300 / 2.54 ≈ 118.11
    expect(posterPxToCm(118.11)).toBeCloseTo(1, 0);
  });

  it("returns 0 for non-finite values", () => {
    expect(posterPxToCm(NaN)).toBe(0);
    expect(posterPxToCm(Infinity)).toBe(0);
  });
});

describe("posterCmToPx", () => {
  it("converts cm to pixels", () => {
    // POSTER_PX_PER_CM = 300 / 2.54 ≈ 118.11, so 10 cm ≈ 1181.1 px
    expect(posterCmToPx(10)).toBeCloseTo(1181.1, 0);
  });

  it("returns 0 for non-finite values", () => {
    expect(posterCmToPx(NaN)).toBe(0);
  });
});

describe("layoutPxFromCm", () => {
  it("rounds to integer pixel value", () => {
    expect(Number.isInteger(layoutPxFromCm(10))).toBe(true);
  });
});

describe("fontSizePxFromCm", () => {
  it("returns at least 1px", () => {
    expect(fontSizePxFromCm(0)).toBe(1);
    expect(fontSizePxFromCm(-1)).toBe(1);
  });

  it("rounds to integer", () => {
    expect(Number.isInteger(fontSizePxFromCm(1))).toBe(true);
  });
});

describe("cmInputNumberFromPx", () => {
  it("returns number with 2 decimal places", () => {
    const result = cmInputNumberFromPx(118);

    expect(result.toString()).toMatch(/^\d+\.?\d{0,2}$/);
  });
});

describe("parseCmNumberInput", () => {
  it("parses valid number string", () => {
    expect(parseCmNumberInput("10")).toBe(10);
    expect(parseCmNumberInput("10.5")).toBe(10.5);
  });

  it("parses comma as decimal separator", () => {
    expect(parseCmNumberInput("10,5")).toBe(10.5);
  });

  it("returns null for invalid input", () => {
    expect(parseCmNumberInput("abc")).toBeNull();
    expect(parseCmNumberInput("")).toBeNull();
  });
});

describe("handlePosterRoundedPxArrowKey", () => {
  const defaultOptions = {
    applyPx: vi.fn(),
    readPx: () => 100,
  };

  it("returns false for non-arrow keys", () => {
    const event = { key: "Enter" } as KeyboardEvent;

    expect(handlePosterRoundedPxArrowKey(event, defaultOptions)).toBe(false);
  });

  it("returns false when alt/meta/ctrl is held", () => {
    const event = { altKey: true, key: "ArrowUp" } as KeyboardEvent;

    expect(handlePosterRoundedPxArrowKey(event, defaultOptions)).toBe(false);
  });

  it("increments value on ArrowUp", () => {
    const applyPx = vi.fn();

    const event = {
      altKey: false,
      ctrlKey: false,
      key: "ArrowUp",
      metaKey: false,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent;

    expect(handlePosterRoundedPxArrowKey(event, { ...defaultOptions, applyPx })).toBe(true);
    expect(applyPx).toHaveBeenCalledWith(101);
    expect(event.preventDefault).toHaveBeenCalled();
  });

  it("decrements value on ArrowDown", () => {
    const applyPx = vi.fn();

    const event = {
      altKey: false,
      ctrlKey: false,
      key: "ArrowDown",
      metaKey: false,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent;

    expect(handlePosterRoundedPxArrowKey(event, { ...defaultOptions, applyPx })).toBe(true);
    expect(applyPx).toHaveBeenCalledWith(99);
  });

  it("respects shift multiplier", () => {
    const applyPx = vi.fn();

    const event = {
      altKey: false,
      ctrlKey: false,
      key: "ArrowUp",
      metaKey: false,
      preventDefault: vi.fn(),
      shiftKey: true,
    } as unknown as KeyboardEvent;

    handlePosterRoundedPxArrowKey(event, { ...defaultOptions, applyPx });
    expect(applyPx).toHaveBeenCalledWith(110);
  });

  it("clamps to minPx", () => {
    const applyPx = vi.fn();

    const event = {
      altKey: false,
      ctrlKey: false,
      key: "ArrowDown",
      metaKey: false,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent;

    handlePosterRoundedPxArrowKey(event, { ...defaultOptions, applyPx, minPx: 50, readPx: () => 50 });
    expect(applyPx).toHaveBeenCalledWith(50);
  });

  it("clamps to maxPx", () => {
    const applyPx = vi.fn();

    const event = {
      altKey: false,
      ctrlKey: false,
      key: "ArrowUp",
      metaKey: false,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent;

    handlePosterRoundedPxArrowKey(event, { ...defaultOptions, applyPx, maxPx: 100, readPx: () => 100 });
    expect(applyPx).toHaveBeenCalledWith(100);
  });
});

describe("element center offset helpers", () => {
  it("elementCenterOffsetXFromPoster computes correctly", () => {
    // Element at (0,0,100,200), poster width 200: center of element = 50, center of poster = 100, offset = -50
    expect(elementCenterOffsetXFromPoster(0, 100, 200)).toBe(-50);
    // Element at (50,0,100,200): center of element = 100, center of poster = 100, offset = 0
    expect(elementCenterOffsetXFromPoster(50, 100, 200)).toBe(0);
    // Element at (100,0,100,200): center of element = 150, center of poster = 100, offset = 50
    expect(elementCenterOffsetXFromPoster(100, 100, 200)).toBe(50);
  });

  it("elementCenterOffsetYFromPoster computes correctly", () => {
    // Element at (0,0,100,100), poster height 200: center of element = 50, center of poster = 100, offset = -50
    expect(elementCenterOffsetYFromPoster(0, 100, 200)).toBe(-50);
    // Element at (0,50,100,100): center of element = 100, center of poster = 100, offset = 0
    expect(elementCenterOffsetYFromPoster(50, 100, 200)).toBe(0);
  });

  it("elementLeftFromCenterOffsetX computes correctly", () => {
    // offset 0, width 100, poster width 200: left = 0 + 100 - 50 = 50
    expect(elementLeftFromCenterOffsetX(0, 100, 200)).toBe(50);
  });

  it("elementTopFromCenterOffsetY computes correctly", () => {
    // offset 0, height 100, poster height 200: top = 0 + 100 - 50 = 50
    expect(elementTopFromCenterOffsetY(0, 100, 200)).toBe(50);
  });
});
