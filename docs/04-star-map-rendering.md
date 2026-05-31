# Star-map rendering

The defining feature: turning a date + time + location (plus display toggles and a theme)
into an SVG of the night sky. Rendering runs **in-process** on the server using a vendored
**d3-celestial** engine executed inside a `jsdom` DOM. The output is split into two stages —
a theme-agnostic **skeleton SVG**, then a **bake** that paints the skeleton with the theme.

Key files:
- `src/server/star-map/{index,render,full-to-skeleton,contract}.ts`
- `src/server/modules/projects/{star-map-skeleton-bake,star-map-service-payload}.ts`
- `src/server/modules/map-theme/merge-defaults.ts` (client mirror: `src/shared/lib/map-theme-merge.ts`)
- Client bake mirror: `src/shared/lib/star-map-bake.ts`
- API: `src/app/api/projects/[projectId]/star-map/route.ts` and `…/star-map/preview/route.ts`
- Assets: `star-map-assets/{engine,lib,data}/` (override path via `STAR_MAP_ASSETS_DIR`)

## Stage 1 — skeleton generation (`render.ts`)

`renderStarMapSkeleton(payload)` (validated by a zod `renderRequestSchema`) calls
`generateStarMap`, which:

1. Spins up a `jsdom` instance (`runScripts: "dangerously"`).
2. Loads the vendored **d3 v3** libraries from `star-map-assets/lib/` (`d3.js`,
   `d3-queue.js`, `d3.geo.projection.js`, `d3.geo.zoom.js`, `topojson.js`).
3. Loads the compiled **Celestial** engine modules from `star-map-assets/engine/`
   (`celestial.js`, `projection.js`, `svg.js`, `kepler.js`, `moon.js`, etc.).
4. Patches `d3.json` to read the astronomy catalogs from `star-map-assets/data/` on the
   filesystem (stars, constellations, boundaries, Milky Way, DSOs, planets, names, time
   zones).
5. Configures the projection, sets the observation date/time and geoposition, and exports an
   SVG.
6. Converts the raw SVG to a **skeleton** via `fullSvgToSkeleton` (the default
   `renderMode: "skeleton"`).

`canvas` (the native node module) is pulled in because jsdom needs a 2D context for the
engine even on the SVG path — hence its inclusion in the Next.js output tracing
(see `13-configuration-deployment.md`).

## The skeleton contract (`contract.ts`)

The skeleton is a normalized SVG with **stable group ids** and **semantic data attributes**,
stripped of all engine CSS — so styling can be applied later without re-rendering.

- `SKELETON_LAYER_IDS` — canonical layer ids: `background`, `grid`, `stars`, `star-names`,
  `star-designations`, `milky-way`, `milky-way-bg`, `const-lines`, `const-names`,
  `const-boundaries`, `planets`, `dsos`, `planet-names`, `dso-names`, `grid-values-lon`,
  `grid-values-lat`, `map-border`.
- `LABEL_KINDS` — `star-name`, `star-designation`, `constellation-name`, `planet-name`,
  `dso-name`, `grid-label-lon`, `grid-label-lat`.
- `DATA_ROLES` — `background`, `star-point`, `grid-line`.

`fullSvgToSkeleton` (`full-to-skeleton.ts`) renames engine group ids to these canonical ids,
removes `<style>` blocks and visual attributes, tags geometry with `data-role`, extracts a
star's spectral class (`data-spectral-tenths`) and approximate radius (`data-size`) from its
path, and replaces `<text>` nodes with placeholder groups carrying
`data-label-kind`/`data-text` (and position hints). The root `<svg>` is marked
`data-render-mode="skeleton"`.

## Stage 2 — theme merge & bake

`mergeStarMapThemeDefaults(config)` resolves a full `MapTheme` (`{ layers: Record<id,
style> }`) from the flat config plus any persisted `mapTheme` overrides. Defaults derive
most colors from `starColor`/`backgroundColor`; label layers default to
`Inter, system-ui, sans-serif` at 11px.

`bakeStarMapSkeleton(skeleton, config)` then walks the skeleton DOM and:
- paints `data-role` geometry (background fill, grid-line stroke, star-point fill),
- paints layer groups (fill layers like `milky-way`/`dsos`/`planets`; stroke layers like
  `const-lines`/`const-boundaries`/plane lines; the `map-border`),
- materializes `<text>` nodes from the label placeholders using the theme typography,
- applies per-layer visibility from the `show*` toggles.

There are **two implementations of the bake**: the server one uses `@xmldom/xmldom`
(`star-map-skeleton-bake.ts`); the client mirror (`shared/lib/star-map-bake.ts`) uses the
browser `DOMParser`, so the editor can re-theme a cached skeleton instantly without a server
round-trip.

The renderer is driven with a neutral "master" payload (`star-map-service-payload.ts`,
master width `STAR_MAP_SERVICE_MASTER_WIDTH_PX = 600`, all layers on, white-on-black) so the
skeleton is theme-independent; real colors come from the bake.

## API endpoints

Under `src/app/api/projects/[projectId]/star-map/`:

- **`GET /star-map`** — fully baked SVG from stored config (public view).
- **`POST /star-map`** — baked SVG with caller overrides (owner-authenticated).
- **`GET /star-map/preview`** — owner-authenticated live preview. Accepts a base64url
  `config` query param. With `clientBake=true` it returns the **skeleton only** (client bakes
  for fast previews); otherwise it returns a server-baked SVG with an `ETag` for `304`
  caching.
