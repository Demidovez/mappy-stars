# Project thumbnails

Project cards on `/projects` show a WebP preview of the full saved poster (same render
pipeline as export, downscaled). Thumbs are generated in the background after each
owner save and stored in Appwrite Storage.

Key files:

- `src/server/modules/projects/project-thumb-service.ts`
- `src/server/modules/export/{project-renderer,content-signature}.ts`
- `src/server/modules/user-images/thumb-generator.ts`
- Route: `src/app/api/projects/[projectId]/thumb/route.ts`
- UI: `src/widgets/page-projects/{ProjectCard,projects-list-preview-loader}.ts`

## Storage

- Bucket: `APPWRITE_STORAGE_BUCKET` (same as user images).
- Layout: `{userId}/project-thumbs/{projectId}.webp`.
- DB columns on `projects`:
  - `thumbStorageFileId` (varchar 64, optional)
  - `thumbContentSignature` (varchar 64, optional) — SHA-256 of render-relevant `config`

**Manual setup:** add optional columns to the `projects` table in Appwrite TablesDB for each
environment (`mappy_stars_dev`, `mappy_stars_prod`):

- `thumbStorageFileId` (varchar 64)
- `thumbContentSignature` (varchar 64)
- `lastSavedAt` (datetime)

Or run `npm run appwrite -- bootstrap`.

## Generation

1. `PUT /api/projects/:id/editor-state` persists config and returns immediately.
2. If `computeProjectContentSignature(config)` differs from stored `thumbContentSignature`,
   `scheduleProjectThumbRefresh` runs fire-and-forget.
3. Service renders `renderProjectSvg` → Resvg (`fitTo` max edge 600px) → sharp WebP
   (max edge 600px) → upload → update DB.
4. Concurrency: `PROJECT_THUMB_MAX_CONCURRENCY` (default 2). Per-project keyed lock
   prevents duplicate renders; stale results are discarded when a newer save lands first.
   The same background path is used when `GET /thumb` finds a missing or stale thumb.

Guest projects (`ownerId === null`) skip thumb generation until claimed.

Template thumbs (`project_templates.thumbStorageFileId`) use the same renderer and bucket;
see `17-project-templates.md`.

## Endpoint

| Method / route | Notes |
| -------------- | ----- |
| `GET /api/projects/[projectId]/thumb` | Owner-authenticated WebP stream. ETag `W/"thumb-{signature}"`. Never renders inline: missing/stale thumbs schedule background refresh (`scheduleProjectThumbRefresh`). Stale stored WebP is still served; if no file exists yet, responds `404` with `apiErrorProjectThumbNotReady`. |

`ProjectSummary` includes `thumbContentSignature` and `lastSavedAt` (editor autosave time; falls
back to `updatedAt` in the list UI when null).

## Client

`useProjectsListPreviews` loads thumbs in parallel (concurrency 6). When the API returns
`apiErrorProjectThumbNotReady`, the loader keeps the card in a loading skeleton and polls
(2s interval, up to ~60s) until the background render stores a thumb. Hard failures show the
inline no-preview placeholder.

## Cleanup

`projectsRepo.remove` deletes the thumb file from Storage along with export artifacts.
