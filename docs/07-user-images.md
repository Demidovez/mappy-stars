# User image gallery

Each user has a personal image library used both as poster-background images and as `image`
elements. Files are stored in a private **Appwrite Storage** bucket; metadata lives in the
`user_images` table inside the selected Appwrite database.

Key files:

- `src/server/modules/user-images/{user-images-service,schemas,user-images.constants}.ts`
- Routes: `src/app/api/user-images/route.ts`, `…/[id]/route.ts`, `…/[id]/file/route.ts`
- UI: `src/features/user-image-gallery/user-image-gallery-dialog.tsx`

## Storage

- Bucket: `APPWRITE_STORAGE_BUCKET`.
  - local development: `mappy-stars-dev-user-images`
  - production: `mappy-stars-prod-user-images`
- Layout: `{userId}/{randomUUID()}.{ext}`.
- The DB stores `displayName` (sanitized original name), `storageFileId`, `mimeType`,
  `sizeBytes`. `widthPx`/`heightPx` exist but are not currently populated.
- Buckets are private. API routes validate ownership in TablesDB and use the server-only
  `APPWRITE_API_KEY` for upload/download/delete operations.

## Constraints

- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/gif` (extension derived
  from MIME).
- Max size: `USER_IMAGE_MAX_BYTES = 50 MiB`.
- Display name is sanitized (`sanitizeDisplayName`): basename only, extension stripped,
  forbidden chars → `_`, trimmed to ≤200 chars, `"Image"` fallback.

## Endpoints (all owner-authenticated)

| Method / route                   | Service                 | Notes                                                                                                    |
| -------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `POST /api/user-images`          | `createFromUpload`      | Multipart `file`. Validates MIME/size, uploads to Storage, inserts the row. **Rate limit: 30 / 60s.**    |
| `GET /api/user-images`           | `listForUser`           | Serialized metadata, newest first (no file bytes).                                                       |
| `PATCH /api/user-images/[id]`    | `updateDisplayName`     | Body `{ displayName }` (1–255). Ownership-checked.                                                       |
| `DELETE /api/user-images/[id]`   | `remove`                | Deletes the row, then removes the Storage file (storage delete errors are logged).                       |
| `GET /api/user-images/[id]/file` | `getFileStreamForOwner` | Streams the file with `Content-Type: <mime>`, `Content-Disposition: inline`. `404` if not owned/missing. |

Serialized image shape: `{ id, displayName, mimeType, sizeBytes, widthPx, heightPx,
createdAt, updatedAt }`.

## Server-side reads (export)

`readFileBufferForOwner(userId, imageId)` returns `{ buffer, mimeType } | null` and fails
silently. The export pipeline uses it to embed poster-background and `image` elements as
base64 data URLs (see `05-export.md`).
