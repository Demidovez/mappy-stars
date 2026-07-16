import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDebouncedUmamiTrack } from "@/shared/lib/umami-debounce";

describe("createDebouncedUmamiTrack", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.umami = { track: vi.fn(), identify: vi.fn() };
  });

  afterEach(() => {
    vi.useRealTimers();
    delete (window as { umami?: unknown }).umami;
  });

  it("coalesces rapid calls with the same event name into one track", () => {
    const debounced = createDebouncedUmamiTrack(400);

    debounced.track("star_map_color_change", { field: "starColor" });
    debounced.track("star_map_color_change", { field: "starColor" });
    debounced.track("star_map_color_change", { field: "mapTheme" });

    expect(window.umami?.track).not.toHaveBeenCalled();

    vi.advanceTimersByTime(400);

    expect(window.umami?.track).toHaveBeenCalledTimes(1);
    expect(window.umami?.track).toHaveBeenCalledWith("star_map_color_change", { field: "mapTheme" });
  });

  it("keeps distinct event names independent", () => {
    const debounced = createDebouncedUmamiTrack(400);

    debounced.track("star_map_color_change", { field: "starColor" });
    debounced.track("star_map_location_set");

    vi.advanceTimersByTime(400);

    expect(window.umami?.track).toHaveBeenCalledTimes(2);
    expect(window.umami?.track).toHaveBeenCalledWith("star_map_color_change", { field: "starColor" });
    expect(window.umami?.track).toHaveBeenCalledWith("star_map_location_set", undefined);
  });

  it("resets the timer on each call for the same name", () => {
    const debounced = createDebouncedUmamiTrack(400);

    debounced.track("canvas_zoom", { source: "wheel" });
    vi.advanceTimersByTime(300);
    debounced.track("canvas_zoom", { source: "wheel" });
    vi.advanceTimersByTime(300);

    expect(window.umami?.track).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);

    expect(window.umami?.track).toHaveBeenCalledTimes(1);
  });

  it("flush sends pending events immediately", () => {
    const debounced = createDebouncedUmamiTrack(400);

    debounced.track("poster_background_change", { field: "color" });
    debounced.flush();

    expect(window.umami?.track).toHaveBeenCalledTimes(1);
    expect(window.umami?.track).toHaveBeenCalledWith("poster_background_change", { field: "color" });

    vi.advanceTimersByTime(400);
    expect(window.umami?.track).toHaveBeenCalledTimes(1);
  });
});
