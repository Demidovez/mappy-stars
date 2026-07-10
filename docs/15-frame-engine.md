# SVG Frame Engine

Universal engine for decorative `canvas-frame` borders. One pure pipeline adapts any frame to any
rectangular poster size and aspect ratio without distortion. It replaces the former `frame-nine-slice`
string builder — the 9-slice frames are now one *preset* of this engine.

Location: [`src/shared/lib/frame-engine/`](../src/shared/lib/frame-engine). Isomorphic (server export via
resvg-js **and** client preview), pure string output, no DOM.

## Pipeline

```
FrameDefinition   authoring model (corners / edges / layers)      types.ts
      │  normalizeFrame()                                          normalize.ts
      ▼
FramePlan         IR: layers of two primitives                    types.ts
      │  layoutFramePlan(rect)                                     layout.ts + distribution.ts
      ▼
LayoutResult      pure geometry: Placement[]                      types.ts
      │  renderFrameSvg(parts)                                     render-svg.ts
      ▼
SVG string        <defs><g> once + <use> ×N (resvg-safe)
```

The four layers are deliberately separate: normalization compiles every frame *type* down to a **two-primitive
vocabulary** the layout engine understands, so new types never touch the core; the geometry `LayoutResult` is
decoupled from serialization so it is unit-testable as numbers and could feed a non-SVG renderer later.

## The two primitives

Every frame reduces to these (in [types.ts](../src/shared/lib/frame-engine/types.ts)):

- **`AnchoredPart`** — one part pinned to a frame anchor (4 corners, edge-midpoints, center, or normalized
  `{nx,ny}`), with size / rotation / offset / flip / enable. → corners, medallions, ornaments.
- **`EdgeTrack`** — a part distributed along one side's segment (net of corner keep-out), governed by a
  `DistributionStrategy`. → edges, repeating patterns.

Consequences: corner-only frame = anchors, no tracks. Repeating pattern = tracks, no anchors. Independent
corners+edges = both. Multiple decor layers = multiple `PlanLayer`s. Arbitrary SVG = any part whose source is
`{kind:"user"|"inline"}`.

## Distribution strategies (edge modes)

Registry in [distribution.ts](../src/shared/lib/frame-engine/distribution.ts). 1-D math (offset/length/flip +
optional crop); layout maps it to 2-D per side. Built-in kinds:

`stretch` · `repeat` (`scale`|`clip`|`gap`) · `mirror` · `flip` · `center` · `space-between` ·
`space-around` · `space-evenly` · `auto-fit`.

Global rules: a degenerate track emits nothing; a strategy that can't place anything falls back to one
stretched tile; tile count is capped at `MAX_TILES` (512).

## Renderer

[render-svg.ts](../src/shared/lib/frame-engine/render-svg.ts): each distinct part body is emitted once as a
`<g>` in `<defs>` (deduped by content), and every placement is a `<use>` of it inside a nested
`<svg viewBox=source>` viewport that windows + scales the source into the destination box. Flip/rotate are
`<g transform>` about the dest centre. Tint is `currentColor` (a single ancestor `color`) for new assets;
legacy black-attribute sheets are tinted once via `tintShapeSvg`. **All primitives used
(`<use>`/`<g>`-def/nested-`<svg viewBox>`/`currentColor`) are validated on resvg-js**, so server export and
browser preview render identically.

## 9-slice preset (the replaced path)

- [nine-slice-preset.ts](../src/shared/lib/frame-engine/nine-slice-preset.ts) — `nineSliceFrameDefinition()`
  expresses a legacy shape as 4 corner + 4 edge parts, each a window into the shared sheet, reproducing the
  old `cornerW × cornerH` geometry exactly.
- Asset authoring contract (how to draw a new frame sheet + how to pick `slice`/`tileMode`):
  [docs/frame-shapes.md](./frame-shapes.md). The SVGs live in `public/frame-shapes/` (fetched by URL at
  runtime); the contract doc is kept here in `docs/`, **not** in the served `public/` folder.
- [nine-slice-frame.ts](../src/shared/lib/frame-engine/nine-slice-frame.ts) — `buildNineSliceFrameSvg()` is the
  single isomorphic entry point (tint → preset → layout → render). Called by:
  - server export: [render-canvas-frame.ts](../src/server/modules/export/element-renderers/render-canvas-frame.ts)
  - client preview: [CanvasFrameNineSlicePreview.tsx](../src/widgets/editor/canvas-stage/previews/CanvasFrameNineSlicePreview.tsx)

The `frame-nine-slice/` folder still holds the **data/loader** layer (catalog, `FrameNineSliceSource`
resolvers, SVG loaders, slice insets) — only the render builder was removed. Stored `CanvasFrameConfig.nineSlice`
projects render unchanged.

## Extending (no edits to existing code)

- **New frame type** → a preset function returning a `FrameDefinition`.
- **New edge mode** → `registerStrategy(kind, impl)` in distribution.ts.
- **New render target** → a new consumer of `LayoutResult`.

## Tests

- Unit (numbers): [distribution](../src/__tests__/shared/lib/frame-engine/distribution.test.ts) ·
  [normalize](../src/__tests__/shared/lib/frame-engine/normalize.test.ts) ·
  [layout](../src/__tests__/shared/lib/frame-engine/layout.test.ts) ·
  [render](../src/__tests__/shared/lib/frame-engine/render-svg.test.ts).
- End-to-end through resvg: [nine-slice-render](../src/__tests__/shared/lib/frame-engine/nine-slice-render.test.ts)
  (all 17 catalog shapes × 3 aspect ratios) and server glue
  [render-canvas-frame](../src/__tests__/server/modules/export/render-canvas-frame.test.ts).

> Cutover was gated on a resvg pixel-diff parity harness (new engine vs the old builder over all 17 shapes ×
> square/portrait/landscape): worst case < 0.1% of pixels (sub-pixel AA only). The harness was retired with the
> old builder; its regression role is now the `nine-slice-render` end-to-end test.
