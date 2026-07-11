import { describe, expect, it } from "vitest";

import { coerceDividerElement } from "@/entities/project/editor/defaults";
import { ProjectElementType } from "@/server/modules/common/enums";
import { normalizeConfig } from "@/server/modules/editor/normalize-config";
import { defaultDividerCustomShapeSource } from "@/shared/lib/divider-shapes/custom-shape";
import { DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-type";

import type { DividerElement } from "@/entities/project";

function baseDividerElement(config: Record<string, unknown>): DividerElement {
  return {
    id: "divider-1",
    type: "divider",
    name: "Divider",
    layerOrder: 0,
    x: 0,
    y: 0,
    width: 200,
    height: 8,
    rotation: 0,
    locked: false,
    visible: true,
    config: config as unknown as DividerElement["config"],
  };
}

describe("normalizeConfig divider", () => {
  it("keeps only schema fields and drops legacy keys", () => {
    const result = normalizeConfig(
      ProjectElementType.Divider,
      {
        color: "#ffffff",
        type: "double",
        lineStyle: "dashed",
        thickness: 4,
        opacity: 80,
        pattern: { lineWeight: 25 },
        legacyFlag: true,
      },
      1000,
      1000,
    );

    expect(result).toEqual({
      color: "#ffffff",
      type: "double",
      opacity: 80,
      pattern: { ...DEFAULT_DIVIDER_PATTERN, lineWeight: 25 },
    });
  });

  it("defaults type to solid when legacy lineStyle is present without type", () => {
    const result = normalizeConfig(
      ProjectElementType.Divider,
      {
        color: "#000000",
        lineStyle: "dotted",
      },
      1000,
      1000,
    );

    expect(result).toMatchObject({ type: "solid" });
    expect(result).not.toHaveProperty("lineStyle");
  });

  it("keeps custom shape config for custom-shape divider", () => {
    const customShape = defaultDividerCustomShapeSource();

    const result = normalizeConfig(
      ProjectElementType.Divider,
      {
        color: "#ffffff",
        type: "custom-shape",
        opacity: 100,
        pattern: DEFAULT_DIVIDER_PATTERN,
        customShape,
      },
      1000,
      1000,
    );

    expect(result).toEqual({
      color: "#ffffff",
      type: "custom-shape",
      opacity: 100,
      pattern: DEFAULT_DIVIDER_PATTERN,
      customShape,
    });
  });

  it("drops customShape for non-custom divider types", () => {
    const result = normalizeConfig(
      ProjectElementType.Divider,
      {
        color: "#ffffff",
        type: "solid",
        customShape: defaultDividerCustomShapeSource(),
      },
      1000,
      1000,
    );

    expect(result).not.toHaveProperty("customShape");
  });
});

describe("normalizeConfig Star map source", () => {
  it("keeps a selected Star map ID and defaults empty values to automatic selection", () => {
    const selected = normalizeConfig(
      ProjectElementType.Date,
      {
        starMapSourceElementId: "star-map-1",
      },
      1000,
      1000,
    );

    const automatic = normalizeConfig(
      ProjectElementType.Coordinates,
      {
        starMapSourceElementId: "  ",
      },
      1000,
      1000,
    );

    expect(selected.starMapSourceElementId).toBe("star-map-1");
    expect(automatic.starMapSourceElementId).toBeNull();
  });

  it("shows both Date and Time by default while preserving explicit choices", () => {
    const defaults = normalizeConfig(ProjectElementType.Date, {}, 1000, 1000);

    const hiddenDate = normalizeConfig(
      ProjectElementType.Date,
      {
        dateTimeSeparator: "pipe",
        showDate: false,
        showTime: true,
      },
      1000,
      1000,
    );

    expect(defaults.showDate).toBe(true);
    expect(defaults.showTime).toBe(true);
    expect(defaults.dateTimeSeparator).toBe("space");
    expect(hiddenDate.showDate).toBe(false);
    expect(hiddenDate.showTime).toBe(true);
    expect(hiddenDate.dateTimeSeparator).toBe("pipe");
  });
});

describe("normalizeConfig coordinates", () => {
  it("trims the location description and limits it to 100 characters", () => {
    const result = normalizeConfig(
      ProjectElementType.Coordinates,
      {
        locationDescription: `  ${"x".repeat(101)}  `,
      },
      1000,
      1000,
    );

    expect(result.locationDescription).toBe("x".repeat(100));
  });

  it("keeps supported coordinate formats and defaults unknown values", () => {
    const dms = normalizeConfig(ProjectElementType.Coordinates, { format: "dms" }, 1000, 1000);
    const unsupported = normalizeConfig(ProjectElementType.Coordinates, { format: "degrees" }, 1000, 1000);

    expect(dms.format).toBe("dms");
    expect(unsupported.format).toBe("decimal");
  });

  it("keeps supported location separators and defaults unknown values", () => {
    const bullet = normalizeConfig(ProjectElementType.Coordinates, { locationSeparator: "bullet" }, 1000, 1000);
    const unsupported = normalizeConfig(ProjectElementType.Coordinates, { locationSeparator: "slash" }, 1000, 1000);

    expect(bullet.locationSeparator).toBe("bullet");
    expect(unsupported.locationSeparator).toBe("newline");
  });

  it("shows location and coordinates by default while preserving explicit choices", () => {
    const defaults = normalizeConfig(ProjectElementType.Coordinates, {}, 1000, 1000);

    const hidden = normalizeConfig(
      ProjectElementType.Coordinates,
      { showLocation: false, showCoordinates: false },
      1000,
      1000,
    );

    expect(defaults.showLocation).toBe(true);
    expect(defaults.showCoordinates).toBe(true);
    expect(hidden.showLocation).toBe(false);
    expect(hidden.showCoordinates).toBe(false);
  });
});

describe("coerceDividerElement", () => {
  it("drops unknown config keys on the client", () => {
    const element = coerceDividerElement(
      baseDividerElement({
        color: "#123456",
        type: "dashed",
        lineStyle: "dotted",
        thickness: 6,
        opacity: 90,
        pattern: DEFAULT_DIVIDER_PATTERN,
        extra: "remove-me",
      }),
    );

    expect(element.config).toEqual({
      color: "#123456",
      type: "dashed",
      opacity: 90,
      pattern: DEFAULT_DIVIDER_PATTERN,
    });
  });
});
