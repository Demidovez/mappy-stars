// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { buildNineSliceFrameSvg } from "@/shared/lib/frame-engine";
import { FRAME_BUILTIN_SHAPES } from "@/shared/lib/frame-nine-slice/catalog";

const COLOR = "#3366cc";
const FRAME_THICKNESS = 60;
const INSET = 20;

const ASPECTS = [
  { name: "square", width: 400, height: 400 },
  { name: "portrait", width: 300, height: 600 },
  { name: "landscape", width: 600, height: 300 },
] as const;

/** A minimal complete 9-slice sheet (black-attribute paint, tinted at render time). */
const SYNTHETIC_SHEET = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect x="10" y="10" width="380" height="380" fill="none" stroke="#000000" stroke-width="24"/></svg>`;

const TARGET = {
  r: Number.parseInt(COLOR.slice(1, 3), 16),
  g: Number.parseInt(COLOR.slice(3, 5), 16),
  b: Number.parseInt(COLOR.slice(5, 7), 16),
};

function near(value: number | undefined, target: number): boolean {
  return Math.abs((value ?? 0) - target) < 50;
}

function isTargetPixel(data: Buffer, i: number): boolean {
  if ((data.at(i + 3) ?? 0) <= 10) {
    return false;
  }

  return near(data.at(i), TARGET.r) && near(data.at(i + 1), TARGET.g) && near(data.at(i + 2), TARGET.b);
}

async function paintedColoredFraction(svg: string, width: number, height: number): Promise<number> {
  const png = Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng());
  const data = await sharp(png).ensureAlpha().raw().toBuffer();

  let colored = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (isTargetPixel(data, i)) {
      colored += 1;
    }
  }

  return colored / (width * height);
}

function assertRenderable(svg: string, width: number, height: number): Promise<number> {
  // Well-formed single root SVG built from a shared def referenced by <use>.
  expect(svg.startsWith("<svg ")).toBe(true);
  expect(svg).toContain(`viewBox="0 0 ${width} ${height}"`);
  expect(svg).toContain("<defs>");
  expect(svg).toContain("<use ");

  return paintedColoredFraction(svg, width, height);
}

describe("nine-slice render (frame engine, end-to-end through resvg)", () => {
  // Catalog-independent coverage: a synthetic sheet through the full tint → preset → layout → render path.
  for (const aspect of ASPECTS) {
    it(`synthetic sheet — ${aspect.name}`, async () => {
      const svg = buildNineSliceFrameSvg({
        rawSvg: SYNTHETIC_SHEET,
        posterW: aspect.width,
        posterH: aspect.height,
        frameThickness: FRAME_THICKNESS,
        inset: INSET,
        slice: { top: 100, right: 100, bottom: 100, left: 100 },
        sourceSize: { width: 400, height: 400 },
        tileMode: "stretch",
        color: COLOR,
        opacityPercent: 100,
      });

      const fraction = await assertRenderable(svg, aspect.width, aspect.height);

      expect(fraction, `synthetic/${aspect.name} painted ${(fraction * 100).toFixed(1)}%`).toBeGreaterThan(0.005);
      expect(fraction).toBeLessThan(0.6);
    });
  }

  // Every builtin catalog shape (currently empty; reactivates automatically when frames are added).
  for (const shape of FRAME_BUILTIN_SHAPES) {
    const raw = readFileSync(join(process.cwd(), "public", "frame-shapes", shape.fileName), "utf8");

    for (const aspect of ASPECTS) {
      it(`${shape.id} — ${aspect.name}`, async () => {
        const svg = buildNineSliceFrameSvg({
          rawSvg: raw,
          posterW: aspect.width,
          posterH: aspect.height,
          frameThickness: FRAME_THICKNESS,
          inset: INSET,
          slice: shape.slice,
          sourceSize: shape.sourceSize,
          tileMode: shape.tileMode,
          color: COLOR,
          opacityPercent: 100,
        });

        const fraction = await assertRenderable(svg, aspect.width, aspect.height);

        expect(fraction, `${shape.id}/${aspect.name} painted ${(fraction * 100).toFixed(1)}%`).toBeGreaterThan(0.005);
        expect(fraction).toBeLessThan(0.6);
      });
    }
  }
});
