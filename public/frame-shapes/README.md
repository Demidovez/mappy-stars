# Frame shape assets

Builtin ornate canvas frames for 9-slice rendering.

## Contract

- Square SVG (`viewBox="0 0 400 400"` recommended).
- Ornament along the edges; center should stay transparent.
- Black (`#000000`) strokes/fills — tinted at render time.
- Each catalog entry in `src/shared/lib/frame-nine-slice/catalog.ts` defines `slice` insets in source coordinates.

## User uploads

Square SVG files only. Slice insets default to 25% of the source width on each side.
