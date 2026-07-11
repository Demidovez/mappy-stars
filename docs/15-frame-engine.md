# Frame shapes

Decorative `canvas-frame` borders (`type: "nine-slice"`) are rendered with true 9-slice scaling:
the four corners of a single SVG asset render at a uniform scale derived from the poster's smaller
dimension, the four edges tile an integer number of ornament repeats between the corners, and the
center stays empty. Tile boundaries are computed from one shared formula so adjacent tiles abut
with no seams — the only distortion is a bounded stretch along each edge's own axis, vanishing as
tile count grows.

Location: [`src/shared/lib/frame-shape/`](../src/shared/lib/frame-shape).

## Assets

Each builtin frame in [`catalog.ts`](../src/shared/lib/frame-shape/catalog.ts) ships **one** SVG
file in `public/frame-shapes/`, plus a `slice` (9-slice cut lines, in the asset's own viewBox
units): a `corner` size (also the edge band's cross-thickness) and one `edgeX`/`edgeY` ornament
repeat window.

Paint must be a `fill="#000000"` (or similar) **attribute**, not inline `style="fill:...`, so the
shared tinting utility (`tintShapeSvg` in
[`shape-assets/tint-shape-svg.ts`](../src/shared/lib/shape-assets/tint-shape-svg.ts)) can recolor
it.

To add a new frame, run these scripts in order (see the JSDoc on `FrameShapeSlice` in
[`catalog.ts`](../src/shared/lib/frame-shape/catalog.ts) for the authoritative steps):

1. `scripts/normalize-frame-shape.mjs` — fixes viewBox, converts style→attributes.
2. `scripts/crop-frame-shape-margin.mjs` — trims any whitespace margin baked into the source art
   (otherwise it shows as a gap between the poster edge and the frame at `inset = 0`).
3. `scripts/measure-frame-slice.mjs` — starting slice values, computed **after** cropping.
4. `scripts/strip-frame-shape-cruft.mjs` — removes dead editor ids left by Illustrator/Inkscape.

Then add a `FRAME_SHAPES` entry and verify visually on a few poster sizes.

## Render

[`build-frame-shape-svg.ts`](../src/shared/lib/frame-shape/build-frame-shape-svg.ts) —
`buildFrameShapeSvg()` tints the asset, computes the corner scale and per-edge tile count from the
poster size, `inset`, and the catalog `slice`, and emits one nested `<svg><use>` window per corner
and per edge tile, all referencing a single `<defs>` copy of the artwork. Tile count per edge is
capped (`MAX_TILES_PER_EDGE`) so an extreme poster aspect ratio can't blow up the output into
thousands of windows. Output is a standalone `<svg viewBox="0 0 posterWidth posterHeight">` — valid
on its own (tests can hand it straight to resvg-js) and valid as a child when embedded inside the
poster's outer `<svg>`, matching every other element renderer in
[`element-renderers/`](../src/server/modules/export/element-renderers).

Called from both:

- server export: [`render-canvas-frame.ts`](../src/server/modules/export/element-renderers/render-canvas-frame.ts)
- client preview: [`CanvasFrameNineSlicePreview.tsx`](../src/widgets/editor/canvas-stage/previews/CanvasFrameNineSlicePreview.tsx)

## Data model

`CanvasFrameConfig.nineSlice` is `FrameShapeSource = { builtinId: string }`
([`source.ts`](../src/shared/lib/frame-shape/source.ts)). `coerceFrameShapeSource` falls back to
the default frame (the first `FRAME_SHAPES` entry) for anything it can't recognize — including a
builtin id that was later removed from the catalog.

`CanvasFrameConfig.strokeWidth` ("Thickness" in the inspector) only applies to the other
(dashed/dotted/solid) `canvas-frame` types, where it's the actual border line width. Nine-slice
frames render exactly as authored in the SVG asset; there is no bold-outline option for them.

## Tests

- [`build-frame-shape-svg.test.ts`](../src/__tests__/shared/lib/frame-shape/build-frame-shape-svg.test.ts) — geometry/transform string assertions, tile cap, degenerate poster size.
- [`render-e2e.test.ts`](../src/__tests__/shared/lib/frame-shape/render-e2e.test.ts) — every catalog frame × several poster aspect ratios, rendered through resvg-js.
