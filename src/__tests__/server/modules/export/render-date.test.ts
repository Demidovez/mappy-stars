import { describe, expect, it } from "vitest";

import { createElement } from "@/entities/project";
import { renderDate } from "@/server/modules/export/element-renderers/render-date";
import { exportFontRegistryKey } from "@/server/modules/export/export-font-registry";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";

import type { RenderableElement } from "@/server/modules/export/element-renderers/types";
import type opentype from "opentype.js";

function createMockFont(): opentype.Font {
  return {
    getAdvanceWidth: () => 10,
    getPath: (_char: string, x: number, y: number) => ({
      toPathData: () => `M${x} ${y} L${x + 10} ${y}`,
    }),
  };
}

function dateElement(starMapSourceElementId: string): RenderableElement {
  return {
    config: {
      align: "center",
      color: "#000000",
      fontFamily: "Georgia",
      fontSize: 34,
      fontWeight: 600,
      format: "long",
      starMapSourceElementId,
    },
    height: 80,
    id: "date-1",
    layerOrder: 0,
    type: "date",
    visible: true,
    width: 500,
    x: 100,
    y: 200,
  } as unknown as RenderableElement;
}

describe("renderDate", () => {
  it("renders date and time from the selected Star map", () => {
    const starMap = createElement("star-map", 0);

    if (starMap.type !== "star-map") {
      throw new Error("Expected a Star map element.");
    }

    starMap.config.date = "2026-07-11";
    starMap.config.time = "21:00:00";

    const svg = renderDate(dateElement(starMap.id), new Map(), [starMap]);

    expect(svg).toContain("July 11, 2026 21:00");
  });

  it("renders the Date and Time on separate lines", () => {
    const starMap = createElement("star-map", 0);

    if (starMap.type !== "star-map") {
      throw new Error("Expected a Star map element.");
    }

    starMap.config.date = "2026-07-11";
    starMap.config.time = "21:00:00";

    const date = dateElement(starMap.id);

    date.height = 200;
    date.config.dateTimeSeparator = "newline";
    date.config.verticalAlign = "bottom";

    const svg = renderDate(date, new Map(), [starMap]);

    expect(svg).toMatch(/>July 11, 2026<\/text>\n\s*<text[\s\S]*>21:00<\/text>/);
    expect(svg).toContain('y="352.4"');
  });

  it("uses the default line height for outlined text when lineHeight is invalid", () => {
    const starMap = createElement("star-map", 0);

    if (starMap.type !== "star-map") {
      throw new Error("Expected a Star map element.");
    }

    const date = dateElement(starMap.id);

    date.config.lineHeight = "invalid";

    const snappedWeight = snapGoogleFontWeight("Georgia", 600);
    const fonts = new Map([[exportFontRegistryKey("Georgia", snappedWeight), createMockFont()]]);
    const svg = renderDate(date, fonts, [starMap]);

    expect(svg).toContain("<path");
    expect(svg).not.toContain("NaN");
  });
});
