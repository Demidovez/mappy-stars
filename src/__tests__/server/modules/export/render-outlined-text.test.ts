import { describe, expect, it } from "vitest";

import { buildOutlinedTextLines, renderOutlinedText } from "@/server/modules/export/render-outlined-text";

import type opentype from "opentype.js";

function createMockFont(advanceWidth: number): opentype.Font {
  return {
    getAdvanceWidth: () => advanceWidth,
    getPath: (_char: string, x: number, y: number) => ({
      toPathData: () => `M${x} ${y} L${x + advanceWidth} ${y}`,
    }),
  };
}

describe("renderOutlinedText", () => {
  it("renders centered outlined text as a path", () => {
    const svg = renderOutlinedText({
      align: "center",
      boxWidth: 200,
      boxX: 0,
      color: "#000000",
      font: createMockFont(10),
      fontSize: 32,
      letterSpacing: 0,
      lines: buildOutlinedTextLines(["AB"], 40, 32, undefined),
    });

    expect(svg).toContain('<path d="');
    expect(svg).toContain('fill="#000000"');
    expect(svg).toContain("M90 40");
  });

  it("expands letter spacing for justified lines", () => {
    const svg = renderOutlinedText({
      align: "justify",
      boxWidth: 30,
      boxX: 0,
      color: "#111111",
      font: createMockFont(10),
      fontSize: 20,
      letterSpacing: 0,
      lines: buildOutlinedTextLines(["AB"], 20, 20, undefined),
    });

    expect(svg).toContain("M20 20");
  });

  it("uses a vertically offset baseline for middle-aligned blocks", () => {
    const svg = renderOutlinedText({
      align: "center",
      boxWidth: 200,
      boxX: 0,
      color: "#000000",
      font: createMockFont(10),
      fontSize: 32,
      letterSpacing: 0,
      lines: buildOutlinedTextLines(["AB"], 60, 32, undefined),
    });

    expect(svg).toContain("M90 60");
  });
});
