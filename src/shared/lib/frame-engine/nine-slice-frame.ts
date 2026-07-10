import { stripShapeSvgRoot, tintShapeSvg } from "../shape-assets/tint-shape-svg";

import { layoutFrame } from "./layout";
import { nineSliceFrameDefinition, nineSliceResolvedParts } from "./nine-slice-preset";
import { renderFrameSvg } from "./render-svg";

import type { NineSliceInsets, NineSliceTileMode } from "./nine-slice-preset";

export interface BuildNineSliceFrameParams {
  /** Paint colour applied to the sheet's fills/strokes. */
  color: string;
  /** Band thickness (legacy `strokeWidth`). */
  frameThickness: number;
  /** Gap from the poster edge to the outer stroke. */
  inset: number;
  /** 0–100. */
  opacityPercent: number;
  posterH: number;
  posterW: number;
  /** Raw (untinted) source SVG for the frame sheet. */
  rawSvg: string;
  slice: NineSliceInsets;
  sourceSize: { height: number; width: number };
  tileMode?: NineSliceTileMode;
}

/**
 * Render a 9-slice canvas frame through the frame engine — the single isomorphic entry point shared by the
 * server export path and the client preview (replaces the legacy `buildCanvasFrameNineSliceMarkup`). Tints
 * the sheet, compiles it to a {@link nineSliceFrameDefinition}, lays it out for the poster, and serializes
 * with the `<defs>/<use>` renderer. Pure string in, pure string out — no DOM, works under resvg and in the
 * browser.
 */
export function buildNineSliceFrameSvg(params: BuildNineSliceFrameParams): string {
  const { rawSvg, posterW, posterH, frameThickness, inset, slice, sourceSize, tileMode, color, opacityPercent } =
    params;

  const tinted = tintShapeSvg(rawSvg, color, opacityPercent);

  const definition = nineSliceFrameDefinition(
    { slice, sourceSize, tileMode, frameThickness, inset },
    { kind: "inline", svg: tinted },
  );

  const layout = layoutFrame(definition, { width: posterW, height: posterH });
  const parts = nineSliceResolvedParts(stripShapeSvgRoot(tinted), sourceSize);
  const opacity = Math.min(1, Math.max(0, opacityPercent / 100));

  return renderFrameSvg(layout, parts, { opacity });
}
