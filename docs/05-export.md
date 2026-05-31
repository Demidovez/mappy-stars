# Export pipeline (PNG / PDF)

A finished poster is exported to a flat **PNG** or a single-page **PDF**. Export is a
**synchronous, in-request render** recorded as a row in `export_jobs` — there is no
background queue. It is gated behind the **Pro** subscription tier and rate-limited.

Key files:
- `src/server/modules/export/{export-service,schemas}.ts`
- Routes: `src/app/api/exports/projects/[projectId]/jobs/route.ts`,
  `src/app/api/exports/jobs/[jobId]/route.ts`,
  `src/app/api/exports/jobs/[jobId]/download/route.ts`
- Client print helpers: `src/shared/lib/{poster-print,poster-dimension-cm}.ts`

## Job model & lifecycle

Stored in `export_jobs` (see `02-database.md`). Three states:

`processing` (set on insert) → `completed` (with `file_name`, `mime_type`,
`payload_base64`) or `failed` (with `error_message`).

The rendered file is stored **base64 in the DB** (`payload_base64`), not on disk.

## Creating an export

**`POST /api/exports/projects/[projectId]/jobs`** — body `{ format: "png" | "pdf" }` (strict
zod). Route config: `runtime = "nodejs"`, `dynamic = "force-dynamic"`, `maxDuration = 120`s.

`createJob(userId, projectId, format)` enforces, in order:
1. **User exists** (else `404`).
2. **Pro tier required** — FREE/PLUS get `403 Forbidden`.
3. **Rate limit** — max **5 exports per 10 minutes** per user (counted from `export_jobs`),
   else `429`.
4. **Project ownership** (else `404`).

It then inserts the job (`processing`), renders synchronously, and updates the row to
`completed` (or `failed` on any error, also throwing a `500`). A (stubbed) "export ready"
email is sent on success.

## Rendering (SVG → PNG → PDF)

`renderProjectSvg(project)` builds one SVG of the whole poster:
- a background rect (`backgroundColor`), then the optional **poster background image**
  (loaded from the user's gallery, embedded as a base64 data URL, with `preserveAspectRatio`
  derived from object-fit/position),
- then every **visible** element in `layerOrder`, dispatched by type:
  - `star-map` → fetched via `getStarMapSvgWithOverrides`, embedded as `<image>`, plus ring
    overlays;
  - `text` (up to 4 lines), `date` (formatted), `coordinates` (lat/lon to 4 dp), `divider`
    (solid/dashed, opacity), `canvas-frame` (rect with inset/radius), `image` (user image as
    data URL, placeholder if missing).
  - All but the frame support rotation; text is XML-escaped.

Then:
- **PNG**: `Buffer.from(new Resvg(svg).render().asPng())` (via `@resvg/resvg-js`).
- **PDF**: a `pdf-lib` document with a single page sized to the poster, embedding the PNG to
  fill the page.

Before rendering, poster dimensions are checked against `EXPORT_MAX_WIDTH` /
`EXPORT_MAX_HEIGHT` (default 100 000 px each) → `400` if exceeded.

The output filename is the slugified project name (`poster` fallback) plus the extension.

## Status & download

- **`GET /api/exports/jobs/[jobId]`** — returns the serialized job (`status`, and
  `fileName`/`mimeType`/`errorMessage` once terminal). Clients poll this. Ownership enforced
  via `getOwnedJob(jobId, userId)`.
- **`GET /api/exports/jobs/[jobId]/download`** — decodes `payload_base64` and streams it with
  `Content-Type: <mime>` and `Content-Disposition: attachment; filename="<file>"`. Requires
  the job to be owned **and** complete (else `400 "Export file is not ready"`).

All three endpoints require auth and are `force-dynamic` (no caching).

## Client print helpers

- `poster-print.ts` — the canonical print scale `POSTER_PX_PER_CM = 300 / 2.54`, edge bounds
  (1…100 000 px), the ISO **A0–A5 portrait/landscape presets**, and helpers to convert
  mm/cm ↔ px and match a pixel size back to a preset.
- `poster-dimension-cm.ts` — UI conversions for cm-backed number inputs (px↔cm with 2-decimal
  display, arrow-key stepping with shift ×10, element-center offset math for layout).
