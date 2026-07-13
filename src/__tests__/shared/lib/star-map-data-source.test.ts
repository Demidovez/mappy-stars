import { describe, expect, it } from "vitest";

import { createElement } from "@/entities/project";
import {
  FALLBACK_COORDINATES,
  formatStarMapDateTime,
  resolveCoordinatesLocationDescription,
  resolveCoordinatesSource,
  resolveDateSource,
  resolveStarMapLocationLabel,
} from "@/shared/lib/star-map-data-source";

const SAMPLE_ISO_DATE = "2026-07-11";
const EXPECTED_ELEMENT_TYPES_ERROR = "Expected test elements to have their requested types.";

describe("Star map data source", () => {
  it("uses the selected Star map for Date and Coordinates", () => {
    const firstMap = createElement("star-map", 0);
    const selectedMap = createElement("star-map", 1);
    const date = createElement("date", 2);
    const coordinates = createElement("coordinates", 3);

    if (
      firstMap.type !== "star-map" ||
      selectedMap.type !== "star-map" ||
      date.type !== "date" ||
      coordinates.type !== "coordinates"
    ) {
      throw new Error(EXPECTED_ELEMENT_TYPES_ERROR);
    }

    selectedMap.config.date = "2026-12-31";
    selectedMap.config.time = "21:30:00";
    selectedMap.config.lat = 40.7128;
    selectedMap.config.lon = -74.006;
    date.config.starMapSourceElementId = selectedMap.id;
    coordinates.config.starMapSourceElementId = selectedMap.id;

    const elements = [firstMap, selectedMap, date, coordinates];

    expect(resolveDateSource(date, elements)).toEqual({ date: "2026-12-31", time: "21:30" });
    expect(resolveCoordinatesSource(coordinates, elements)).toEqual({ lat: 40.7128, lon: -74.006 });
  });

  it("uses the first Star map when the configured source no longer exists", () => {
    const firstMap = createElement("star-map", 0);
    const date = createElement("date", 1);

    if (firstMap.type !== "star-map" || date.type !== "date") {
      throw new Error(EXPECTED_ELEMENT_TYPES_ERROR);
    }

    firstMap.config.date = SAMPLE_ISO_DATE;
    firstMap.config.time = "09:45";
    date.config.starMapSourceElementId = "removed-map";

    expect(resolveDateSource(date, [firstMap, date])).toEqual({ date: SAMPLE_ISO_DATE, time: "09:45" });
  });

  it("uses Paris and midnight when the poster has no Star map", () => {
    const date = createElement("date", 0);
    const coordinates = createElement("coordinates", 1);

    if (date.type !== "date" || coordinates.type !== "coordinates") {
      throw new Error(EXPECTED_ELEMENT_TYPES_ERROR);
    }

    const result = resolveDateSource(date, [date, coordinates]);

    expect(result.time).toBe("00:00");
    expect(result.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(resolveCoordinatesSource(coordinates, [date, coordinates])).toEqual(FALLBACK_COORDINATES);
  });

  it("formats the source date and time for display", () => {
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "long", "21:00:00")).toBe("July 11, 2026 21:00");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "short", "21:00:00")).toBe("Jul 11, 2026 21:00");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "numeric", "21:00:00")).toBe("7/11/2026 21:00");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "day-month-long", "21:00:00")).toBe("11 July 2026 21:00");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "day-month-short", "21:00:00")).toBe("11 Jul 2026 21:00");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "day-month-numeric", "21:00:00")).toBe("11/07/2026 21:00");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "day-month-dotted", "21:00:00")).toBe("11.07.2026 21:00");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "iso", "21:00:00")).toBe(`${SAMPLE_ISO_DATE} 21:00`);
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "long", "21:00:00", { showTime: false })).toBe("July 11, 2026");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "long", "21:00:00", { showDate: false })).toBe("21:00");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "long", "21:00:00", { showDate: false, showTime: false })).toBe("");
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "long", "21:00:00", { dateTimeSeparator: "pipe" })).toBe(
      "July 11, 2026 | 21:00",
    );
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "long", "21:00:00", { dateTimeSeparator: "newline" })).toBe(
      "July 11, 2026\n21:00",
    );
    expect(formatStarMapDateTime(SAMPLE_ISO_DATE, "long", "21:00:00", { dateTimeSeparator: "time-parentheses" })).toBe(
      "July 11, 2026 (21:00)",
    );
  });

  it("reads the star map search label for coordinates when enabled", () => {
    const starMap = createElement("star-map", 0);
    const coordinates = createElement("coordinates", 1);

    if (starMap.type !== "star-map" || coordinates.type !== "coordinates") {
      throw new Error(EXPECTED_ELEMENT_TYPES_ERROR);
    }

    starMap.config.locationLabel = "Bega Valley Shire Council, Australia";
    coordinates.config.locationDescription = "Moskow";
    coordinates.config.useStarMapLocationLabel = true;
    coordinates.config.starMapSourceElementId = starMap.id;

    const elements = [starMap, coordinates];

    expect(resolveStarMapLocationLabel(coordinates.config.starMapSourceElementId, elements)).toBe(
      "Bega Valley Shire Council, Australia",
    );
    expect(resolveCoordinatesLocationDescription(coordinates, elements)).toBe("Bega Valley Shire Council, Australia");
  });

  it("keeps the manual location description when star map search sync is disabled", () => {
    const starMap = createElement("star-map", 0);
    const coordinates = createElement("coordinates", 1);

    if (starMap.type !== "star-map" || coordinates.type !== "coordinates") {
      throw new Error(EXPECTED_ELEMENT_TYPES_ERROR);
    }

    starMap.config.locationLabel = "Bega Valley Shire Council, Australia";
    coordinates.config.locationDescription = "Moskow";
    coordinates.config.useStarMapLocationLabel = false;
    coordinates.config.starMapSourceElementId = starMap.id;

    expect(resolveCoordinatesLocationDescription(coordinates, [starMap, coordinates])).toBe("Moskow");
  });

  it("falls back to the manual location description when sync is enabled but the star map has no search label", () => {
    const starMap = createElement("star-map", 0);
    const coordinates = createElement("coordinates", 1);

    if (starMap.type !== "star-map" || coordinates.type !== "coordinates") {
      throw new Error(EXPECTED_ELEMENT_TYPES_ERROR);
    }

    coordinates.config.locationDescription = "Moskow";
    coordinates.config.useStarMapLocationLabel = true;
    coordinates.config.starMapSourceElementId = starMap.id;

    expect(resolveCoordinatesLocationDescription(coordinates, [starMap, coordinates])).toBe("Moskow");
  });
});
