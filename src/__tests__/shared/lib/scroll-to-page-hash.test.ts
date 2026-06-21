import { beforeAll, describe, expect, it, vi } from "vitest";

import { scrollToPageHash, scrollToPageTop } from "@/shared/lib/scroll-to-page-hash";

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

describe("scrollToPageTop", () => {
  it("scrolls document element into view", () => {
    const scrollIntoView = vi.fn();

    document.documentElement.scrollIntoView = scrollIntoView;
    scrollToPageTop();
    expect(scrollIntoView).toHaveBeenCalled();
  });
});

describe("scrollToPageHash", () => {
  it("returns false for non-hash href", () => {
    expect(scrollToPageHash("https://example.com")).toBe(false);
  });

  it("returns false when element not found", () => {
    expect(scrollToPageHash("#nonexistent")).toBe(false);
  });

  it("scrolls to existing element and returns true", () => {
    const el = document.createElement("div");

    el.id = "test-section";
    document.body.appendChild(el);

    const scrollIntoView = vi.fn();

    el.scrollIntoView = scrollIntoView;

    const pushState = vi.fn();

    window.history.pushState = pushState;

    expect(scrollToPageHash("#test-section")).toBe(true);
    expect(scrollIntoView).toHaveBeenCalled();
    expect(pushState).toHaveBeenCalledWith(null, "", "#test-section");

    document.body.removeChild(el);
  });
});
