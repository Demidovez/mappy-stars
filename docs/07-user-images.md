# User image gallery

Each user has a personal image library used both as poster-background images and as `image`
elements. Files are stored **on disk** (one directory per user); metadata lives in the
`user_images` table.

Key files:
- `src/server/modules/user-images/{user-images-service,schemas,user-images.constants}.ts`
- Routes: `src/app/api/user-images/route.ts`, `…/[id]/route.ts`, `…/[id]/file/route.ts`
- UI: `src/features/user-image-gallery/user-image-gallery-dialog.tsx`

## Storage

- Root: `USER_UPLOADS_DIR` (fallback `<cwd>/data/user-uploads`). In Docker this is a mounted
  volume at `/data/user-uploads`.
- Layout: `{root}/{userId}/{storageFileName}`, where `storageFileName` is
  `{randomUUID()}.{ext}` to avoid collisions.
- The DB stores `display_name` (sanitized original name), `storage_file_name`, `mime_type`,
  `size_bytes`. `width_px`/`height_px` exist but are not currently populated.

## Constraints

- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/gif` (extension derived
  from MIME).
- Max size: `USER_IMAGE_MAX_BYTES = 50 MiB`.
- Display name is sanitized (`sanitizeDisplayName`): basename only, extension stripped,
  forbidden chars → `_`, trimmed to ≤200 chars, `"Image"` fallback.

## Endpoints (all owner-authenticated)

| Method / route | Service | Notes |
| --- | --- | --- |
| `POST /api/user-images` | `createFromUpload` | Multipart `file`. Validates MIME/size, sanitizes name, writes to the user dir, inserts the row. **Rate limit: 30 / 60s.** |
| `GET /api/user-images` | `listForUser` | Serialized metadata, newest first (no file bytes). |
| `PATCH /api/user-images/[id]` | `updateDisplayName` | Body `{ displayName }` (1–255). Ownership-checked. |
| `DELETE /api/user-images/[id]` | `remove` | Deletes the row, then unlinks the file (missing file is tolerated). |
| `GET /api/user-images/[id]/file` | `getFileStreamForOwner` | Streams the file with `Content-Type: <mime>`, `Content-Disposition: inline`. `404` if not owned/missing. |

Serialized image shape: `{ id, displayName, mimeType, sizeBytes, widthPx, heightPx,
createdAt, updatedAt }`.

## Server-side reads (export)

`readFileBufferForOwner(userId, imageId)` returns `{ buffer, mimeType } | null` and fails
silently. The export pipeline uses it to embed poster-background and `image` elements as
base64 data URLs (see `05-export.md`).
