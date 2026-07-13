import { describe, expect, it } from "vitest";

import { timezoneOffsetHoursFromGeoapify } from "@/server/modules/places/timezone-offset";

describe("timezoneOffsetHoursFromGeoapify", () => {
  it("returns undefined when timezone metadata is missing", () => {
    expect(timezoneOffsetHoursFromGeoapify(undefined)).toBeUndefined();
  });

  it("prefers DST offset when available", () => {
    expect(
      timezoneOffsetHoursFromGeoapify({
        offset_STD_seconds: 10_800,
        offset_DST_seconds: 14_400,
      }),
    ).toBe(4);
  });

  it("falls back to standard offset", () => {
    expect(
      timezoneOffsetHoursFromGeoapify({
        offset_STD_seconds: 10_800,
      }),
    ).toBe(3);
  });
});
