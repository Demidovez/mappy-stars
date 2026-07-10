import { describe, expect, it } from "vitest";

import { getProjectCardStarMapLine } from "@/widgets/page-projects/project-card-star-map-line";

describe("getProjectCardStarMapLine", () => {
  it("returns a single not-configured label when date and location are missing", () => {
    expect(
      getProjectCardStarMapLine({
        starMapDate: null,
        starMapLat: null,
        starMapLon: null,
      }),
    ).toEqual({
      primaryLabel: "Not configured",
      locationLabel: null,
      isFullyUnconfigured: true,
    });
  });

  it("marks missing location when only the date is set", () => {
    const line = getProjectCardStarMapLine({
      starMapDate: "2026-07-07",
      starMapLat: null,
      starMapLon: null,
    });

    expect(line.isFullyUnconfigured).toBe(false);
    expect(line.primaryLabel).toContain("2026");
    expect(line.locationLabel).toBe("Location not configured");
  });

  it("marks missing date when only the location is set", () => {
    const line = getProjectCardStarMapLine({
      starMapDate: null,
      starMapLat: 55.7558,
      starMapLon: 37.6173,
    });

    expect(line.primaryLabel).toBe("Date not configured");
    expect(line.locationLabel).toContain("55.7558");
  });
});
