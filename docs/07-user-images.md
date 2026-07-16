# User image gallery

Each user has a personal image library used both as poster-background images and as `image`
elements. Files are stored in a private **Appwrite Storage** bucket; metadata lives in the
`user_images` table inside the selected Appwrite database.

Key files:

- `src/server/modules/user-images/{user-images-service,user-images-limits,thumb-generator,schemas,user-images.constants}.ts`
- Routes: `src/app/api/user-images/route.ts`, `…/[id]/route.ts`, `…/[id]/file/route.ts`, `…/[id]/thumb/route.ts`
- UI: `src/features/user-image-gallery/UserImageGalleryDialog.tsx`

## Storage

- Bucket: `APPWRITE_STORAGE_BUCKET`.
  - local development: `mappy-stars-dev-user-images`
  - production: `mappy-stars-prod-user-images`
- Original layout: `{userId}/{randomUUID()}.{ext}`.
- Thumbnail layout: `{userId}/thumbs/{randomUUID}.webp` (WebP, max edge 256px).
- The DB stores `displayName`, `storageFileId`, `thumbStorageFileId`, `mimeType`, `sizeBytes`,
  `widthPx`, `heightPx`.
- Buckets are private. API routes validate ownership in TablesDB and use the server-only
  `APPWRITE_API_KEY` for upload/download/delete operations.

**Manual setup:** add optional string column `thumbStorageFileId` (size 64, not required) to the `user_images` table in Appwrite TablesDB for each environment (`mappy_stars_dev`, `mappy_stars_prod`).

## Plan limits

| Plan | Max images | Max file size |
| ---- | ---------- | ------------- |
| FREE | 10         | 10 MiB        |
| PLUS | 1000       | 300 MiB       |

Constants live in `user-images-limits.ts`. Upload enforcement is server-side in `createFromUpload`.

Raster uploads are also capped at `USER_IMAGE_MAX_PIXELS` (50 MP, in `user-images.constants.ts`): the
header dimensions are read before any full decode and an over-cap image is rejected with
`IMAGE_DIMENSIONS_TOO_LARGE`. This stops a compression bomb (a small-byte, huge-resolution file) from
OOM-ing the thumbnail (`sharp`) and poster (`resvg`) pipelines, which allocate ~4 bytes/pixel. SVGs are
exempt (no meaningful pixel count; guarded by sanitization + byte size).

## Constraints

- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/gif` (extension derived from MIME).
- Display name rules: shared `sanitize-display-name.ts` — forbidden path chars rejected on rename; uploads auto-sanitize.
- Thumbnails generated with `sharp` on upload; missing thumbs are backfilled lazily on `GET …/thumb`.

## Endpoints (all owner-authenticated)

| Method / route                    | Service                  | Notes                                                                      |
| --------------------------------- | ------------------------ | -------------------------------------------------------------------------- |
| `POST /api/user-images`           | `createFromUpload`       | Multipart `file`. Tier limits, thumb generation. **Rate limit: 30 / 60s.** |
| `GET /api/user-images`            | `listForUser`            | Serialized metadata, newest first (no file bytes).                         |
| `PATCH /api/user-images/[id]`     | `updateDisplayName`      | Body `{ displayName }` (basename only). Ownership-checked.                 |
| `DELETE /api/user-images/[id]`    | `remove`                 | Deletes row, original + thumb in Storage.                                  |
| `GET /api/user-images/[id]/file`  | `getFileStreamForOwner`  | Original file stream.                                                      |
| `GET /api/user-images/[id]/thumb` | `getThumbStreamForOwner` | WebP thumbnail for gallery grid.                                           |

Serialized image shape: `{ id, displayName, mimeType, sizeBytes, widthPx, heightPx, createdAt, updatedAt }`.

## Server-side reads (export)

`readFileBufferForOwner(userId, imageId)` returns `{ buffer, mimeType } | null` and fails
silently. The export pipeline uses it to embed poster-background and `image` elements as
base64 data URLs (see `05-export.md`).
