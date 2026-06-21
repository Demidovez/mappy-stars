import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getUmamiConfig, trackUmamiEvent, trackUmamiEventOnce } from "@/shared/lib/umami";

const TEST_EVENT = "test-event";
const TEST_EVENT_DATA = { key: "value" };

describe("getUmamiConfig", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns null when env vars are not set", () => {
    delete process.env.NEXT_PUBLIC_UMAMI_HOST;
    delete process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
    expect(getUmamiConfig()).toBeNull();
  });

  it("returns config when env vars are set", () => {
    process.env.NEXT_PUBLIC_UMAMI_HOST = "https://umami.example.com";
    process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID = "abc-123";

    const config = getUmamiConfig();

    expect(config).toEqual({
      host: "https://umami.example.com",
      websiteId: "abc-123",
    });
  });

  it("strips trailing slash from host", () => {
    process.env.NEXT_PUBLIC_UMAMI_HOST = "https://umami.example.com/";
    process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID = "abc-123";
    expect(getUmamiConfig()?.host).toBe("https://umami.example.com");
  });
});

describe("trackUmamiEvent", () => {
  it("calls window.umami.track when available", () => {
    const track = vi.fn();

    window.umami = { track, identify: vi.fn() };
    trackUmamiEvent(TEST_EVENT, TEST_EVENT_DATA);
    expect(track).toHaveBeenCalledWith(TEST_EVENT, TEST_EVENT_DATA);
  });

  it("does not throw when umami is undefined", () => {
    delete (window as { umami?: unknown }).umami;
    expect(() => trackUmamiEvent(TEST_EVENT)).not.toThrow();
  });
});

describe("trackUmamiEventOnce", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("tracks event on first call and skips subsequent calls", () => {
    const track = vi.fn();

    window.umami = { track, identify: vi.fn() };

    trackUmamiEventOnce(TEST_EVENT, TEST_EVENT_DATA);
    expect(track).toHaveBeenCalledTimes(1);

    trackUmamiEventOnce(TEST_EVENT, TEST_EVENT_DATA);
    expect(track).toHaveBeenCalledTimes(1);
  });
});
