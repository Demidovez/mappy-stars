# Frame shape assets

Builtin decorative canvas frames for 9-slice rendering. Each frame adapts to any rectangular canvas
size: corners keep their size, edges either stretch or tile depending on the catalog entry.

## Contract

- Rectangular SVG normalized to a `0 0 W H` viewBox with content starting at the origin.
- Ornament along the edges; the center must stay transparent.
- Paint expressed as `fill=`/`stroke=` **attributes** in black (`#000000`) — tinted at render time.
  (CSS `style="fill:…"` is NOT recolored by the tinter, so it must not be used.)
- A complete frame (all four sides + corners). Region fragments are clipped (`overflow="hidden"`),
  so each slice only paints its own border — the opposite borders must not be relied on to bleed in.
- Each catalog entry in `src/shared/lib/frame-nine-slice/catalog.ts` defines `slice` insets (source
  units), `sourceSize` (matching the viewBox), and `tileMode` (`"tile"` to repeat edge motifs,
  `"stretch"` for plain line edges).

## Provenance

Extracted and cleaned from the stock SVG sheets in the repo-root `assets/` folder:

- `6844416` → `ornate-corners` (a single complete frame).
- `12188637` grid → `floral-corners`, `sunburst-corners`, `coil-loop`, `hatched`, `square-wave`, `arrows`.
- `1045163` (a "Border Frame Collection" showcase of L-shaped edge samples) → the `coll-*` frames.
  Each sample's horizontal + vertical strip was composed into a full frame (strip on top/bottom and
  left/right, mirrored). The "designed by freepik.com" watermark was dropped — verify licensing before
  shipping these publicly.

The sheets were split by computing per-path bounding boxes, partitioning by grid cell / sample,
normalizing paint to black attributes, and re-origining each frame to a `0 0 W H` viewBox.

## User uploads

Any rectangular SVG following the contract above. Slice insets default to 25% of each dimension.
