# Export pipeline (PNG / PDF)

A finished poster is exported to a flat **PNG** or a single-page **PDF**. Export is gated by **credits** (not subscription tier alone) and recorded as a row in `export_jobs`. The render runs **in the background** after the API returns; the client polls job status and downloads the artifact when ready.

Key files:

- `src/server/modules/export/{export-service,artifact-generator,project-renderer,schemas}.ts`
- Routes: `src/app/api/exports/projects/[projectId]/jobs/route.ts`,
  `src/app/api/exports/jobs/[jobId]/route.ts`,
  `src/app/api/exports/jobs/[jobId]/download/route.ts`
- Credit pricing: `src/shared/lib/export-credit-pricing.ts`
- Client: `src/features/save-project/useExportPoster.ts`, `src/shared/api/client.ts` (`exportProjectPoster`)

## Job model & lifecycle

Stored in `export_jobs` (see `02-database.md`). Three states:

`processing` (set on insert) → `completed` (with `fileName`, `mimeType`, `storageFileId`) or `failed` (with `errorMessage`).

The rendered file is uploaded to **Appwrite Storage**; the row stores `storageFileId`, not inline bytes.

## Creating an export

**`POST /api/exports/projects/[projectId]/jobs`** — body `{ format: "png" | "pdf" }` (strict zod). Returns **`202 Accepted`** with the `processing` job.

Route config: `runtime = "nodejs"`, `dynamic = "force-dynamic"`.

`createJob(userId, projectId, format)`:

1. **User exists** (else `404`).
2. **Project ownership** (else `404`).
3. **Reusable export** — if a completed job for the same `contentSignature` (SHA-256 of render-relevant `config`) and format still has its storage file, returns it immediately (**free re-download**). Legacy jobs with `contentSignature = null` fall back to the pre-signature rule: job `createdAt` ≥ project `updatedAt`.
4. **Lost artifact recovery** — if a paid export row exists but the storage file is gone, re-renders **without charging** again.
5. Otherwise **paid export**:
   - Validates poster dimensions (`EXPORT_MAX_WIDTH` / `EXPORT_MAX_HEIGHT` / `EXPORT_MAX_AREA_PX`).
   - **Rate limit** — max **5 exports per 10 minutes** per user (DB-counted), else `429`.
   - **Debits credits** synchronously (`calculateExportCreditCost` from format, poster size preset, custom divider shape, nine-slice canvas frame).
   - Inserts job (`processing`) and schedules background render.

Credits are debited before render starts; on render failure or stuck-job reconciliation, credits are **refunded** via `export_refund` ledger entries.

## Background render

`scheduleExportRender` runs asynchronously (fire-and-forget). Concurrency is limited by `EXPORT_MAX_CONCURRENCY` (default `1`) via an in-process semaphore — heavy work (jsdom + Celestial + resvg) is queued rather than piled up.

On success the service uploads the artifact to Storage, updates the job to `completed`, and sends a (stub) export-ready email. On failure it marks the job `failed` and refunds debited credits.

**Stuck-job reconciler** (`reconcileStuckExportJobs`): jobs left in `processing` longer than `EXPORT_STUCK_JOB_TIMEOUT_MS` are failed and refunded. Runs on boot and every `EXPORT_RECONCILE_INTERVAL_MS` (set to `0` to disable periodic sweep).

## Rendering (SVG → PNG → PDF)

`renderProjectSvg(project)` builds one SVG of the whole poster:

- a background rect (`backgroundColor`), then the optional **poster background image** (loaded from the user's gallery, embedded as a base64 data URL, with `preserveAspectRatio` derived from object-fit/position),
- then every **visible** element in `layerOrder`, dispatched by type:
  - `star-map` → fetched via `getStarMapSvgWithOverrides`, embedded as `<image>`;
  - `text` (up to 4 lines), `date` (formatted), `coordinates` (lat/lon to 4 dp), `divider` (solid/dashed, opacity), `canvas-frame` (rect with inset/radius), `image` (user image as data URL, placeholder if missing).
  - All but the frame support rotation; text is XML-escaped.

Then:

- **PNG**: `Buffer.from(new Resvg(svg).render().asPng())` (via `@resvg/resvg-js`).
- **PDF**: a `pdf-lib` document with a single page sized to the poster, embedding the PNG to fill the page.

The output filename is the slugified project name (`poster` fallback) plus the extension.

## Status & download

- **`GET /api/exports/jobs/[jobId]`** — returns the serialized job (`status`, and `fileName`/`mimeType`/`errorMessage` once terminal). Clients poll this. Ownership enforced via `getOwnedJob(jobId, userId)`.
- **`GET /api/exports/jobs/[jobId]/download`** — streams the Storage artifact with `Content-Type` and `Content-Disposition: attachment`. Requires the job to be owned **and** complete with a valid `storageFileId` (else `409`).

All three endpoints require auth and are `force-dynamic` (no caching).

## Client print helpers

- `poster-print.ts` — the canonical print scale `POSTER_PX_PER_CM = 300 / 2.54`, edge bounds (1…100 000 px), the ISO **A0–A5 portrait/landscape presets**, and helpers to convert mm/cm ↔ px and match a pixel size back to a preset.
- `poster-dimension-cm.ts` — UI conversions for cm-backed number inputs (px↔cm with 2-decimal display, arrow-key stepping with shift ×10, element-center offset math for layout).
