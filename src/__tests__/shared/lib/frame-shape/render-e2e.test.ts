// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { buildFrameShapeSvg } from "@/shared/lib/frame-shape/build-frame-shape-svg";
import { FRAME_SHAPES } from "@/shared/lib/frame-shape/catalog";

const COLOR = "#3366cc";
const INSET = 20;

const ASPECTS = [
  { name: "square", width: 400, height: 400 },
  { name: "portrait", width: 300, height: 600 },
  { name: "landscape", width: 600, height: 300 },
  { name: "extreme-tall", width: 250, height: 1200 },
  { name: "tiny (corner clamp)", width: 120, height: 120 },
] as const;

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

describe("frame-shape render (end-to-end through resvg)", () => {
  for (const shape of FRAME_SHAPES) {
    for (const aspect of ASPECTS) {
      it(`${shape.id} — ${aspect.name}`, async () => {
        const raw = readFileSync(join(process.cwd(), "public", "frame-shapes", shape.fileName), "utf8");

        const svg = buildFrameShapeSvg({
          rawSvg: raw,
          slice: shape.slice,
          posterWidth: aspect.width,
          posterHeight: aspect.height,
          inset: INSET,
          color: COLOR,
          opacityPercent: 100,
        });

        const fraction = await paintedColoredFraction(svg, aspect.width, aspect.height);

        expect(fraction, `${shape.id}/${aspect.name} painted ${(fraction * 100).toFixed(1)}%`).toBeGreaterThan(0.01);
        expect(fraction).toBeLessThan(0.9);
      });
    }
  }
});
