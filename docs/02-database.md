# Data model

Application data is stored in **Appwrite TablesDB** on the shared self-hosted Appwrite
instance (`https://appwrite.shoomit.com/v1`, project `mappy-stars`). Two databases isolate
environments: `mappy_stars_dev` for local development and `mappy_stars_prod` for production.
The runtime database is selected with `APPWRITE_DATABASE_ID`.

Key files: `src/server/db/types.ts`, `src/server/db/tables.ts`,
`src/server/db/repositories/*`, `src/server/appwrite/config.ts`,
`scripts/appwrite.mjs`, `scripts/appwrite-bootstrap.mjs`, `src/server/modules/common/enums.ts`,
`src/server/modules/editor/project-config.ts`.

> Do not put project tables in a shared catch-all database. Future projects should follow the
> same naming convention: `{project_slug}_{env}` for Appwrite database ids.

## Bootstrap

Run once per environment (or in CI) to create tables and columns idempotently:

```bash
npm run appwrite -- bootstrap
```

Requires `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, and
`APPWRITE_API_KEY` with `databases.*`, `users.*`, and `files.*` scopes.

Bootstrap is **idempotent** — it adds missing tables/columns but does not delete legacy
schema. After a breaking schema change, clear old rows/tables manually in Appwrite Console
(see [Resetting dev data](#resetting-dev-data) below).

## Access layer

Server modules use thin repositories under `src/server/db/repositories/` that wrap
`node-appwrite` `TablesDB` (`listRows`, `getRow`, `createRow`, `updateRow`, `deleteRow`).
Foreign keys are plain string attributes (`ownerId`, `projectId`, `userId`), not Appwrite
relationship columns. Row types live in `src/server/db/types.ts`; Appwrite row parsing is in
`src/server/db/rows.ts`.

## Enums

Enum values are stored as Appwrite enum columns or varchar fields. TS constants live in
`common/enums.ts`.

- Project element types: `star-map`, `date`, `divider`, `text`, `coordinates`, `canvas-frame`, `image`
- Subscription tiers: `FREE`, `PLUS`

## Tables

Eight tables exist in each database:

| Table                 | Purpose                                            |
| --------------------- | -------------------------------------------------- |
| `users`               | App profile, credits, subscription tier            |
| `projects`            | Poster metadata, guest token fields, `config` JSON |
| `project_templates`   | Curated starter posters (admin-published snapshots) — see `17-project-templates.md` |
| `user_images`         | Gallery metadata (`storageFileId` → Storage)       |
| `export_jobs`         | PNG/PDF export job state and payload               |
| `subscriptions`       | Subscription history                               |
| `credit_transactions` | Append-only credits ledger                         |
| `payments`            | Payment records                                    |

### `users`

| Column (camelCase)        | Type     | Notes                                        |
| ------------------------- | -------- | -------------------------------------------- |
| `$id`                     | string   | same as Appwrite Account `$id`               |
| `email`                   | string   | unique per database                          |
| `displayName`             | string   | optional                                     |
| `avatarUrl`               | string   | optional; Google profile photo or custom URL |
| `avatarColor`             | string   | optional; fallback avatar tint               |
| `subscriptionTier`        | enum     | `FREE` / `PLUS`                              |
| `credits`                 | integer  |                                              |
| `promoCodeActivatedAt`    | datetime | optional                                     |
| `createdAt` / `updatedAt` | datetime |                                              |

### `projects`

| Column (camelCase)        | Type     | Notes                            |
| ------------------------- | -------- | -------------------------------- |
| `name`                    | string   | display name                     |
| `ownerId`                 | string   | null = guest project             |
| `guestTokenHash`          | string   | SHA-256 hex of guest token       |
| `guestTokenExpiresAt`     | datetime | optional                         |
| `config`                  | longtext | JSON poster document (see below) |
| `createdAt` / `updatedAt` | datetime |                                  |

`ownerId` null means a guest project. `guestTokenHash` stores SHA-256 hex of the guest token.

The `config` column holds the full poster document as JSON (`ProjectConfig`, version `1`):

```json
{
  "version": 1,
  "width": 3508,
  "height": 4961,
  "background": {
    "color": "#0f172a",
    "imageId": null,
    "objectFit": "cover",
    "objectPosition": "center",
    "imageVisible": true
  },
  "elements": [
    /* EditorElement[] */
  ]
}
```

Poster dimensions default to A3 portrait @ 300dpi (`3508` × `4961`) in application code.
Parse/serialize helpers: `parseProjectConfig`, `serializeProjectConfig`, `mergeProjectConfig`
in `src/server/modules/editor/project-config.ts`.

### `project_templates`

| Column (camelCase)        | Type     | Notes                            |
| ------------------------- | -------- | -------------------------------- |
| `sourceProjectId`         | string   | unique — one template per source project |
| `name`                    | string   | public title                     |
| `description`             | longtext | card / carousel copy             |
| `config`                  | longtext | frozen `ProjectConfig` JSON      |
| `disabled`                | boolean  | hidden from public list when true |
| `thumbStorageFileId`      | string   | WebP preview in Storage          |
| `sortOrder`               | integer  | public list order (ascending)    |
| `createdAt` / `updatedAt` | datetime |                                  |

Indexes: unique on `sourceProjectId`; key on `(disabled, sortOrder)`.

### `user_images`

`storageFileId` references a file in the environment-specific Storage bucket
(`APPWRITE_STORAGE_BUCKET`). Layout on disk: `{userId}/{randomId}.{ext}`.

### `export_jobs`

| Column (camelCase)        | Type     | Notes                                   |
| ------------------------- | -------- | --------------------------------------- |
| `userId`                  | string   | owner                                   |
| `projectId`               | string   | source project                          |
| `format`                  | string   | `png` or `pdf`                          |
| `status`                  | string   | `processing`, `completed`, or `failed`  |
| `fileName`                | string   | set when completed                      |
| `mimeType`                | string   | set when completed                      |
| `storageFileId`           | string   | Appwrite Storage file id when completed |
| `contentSignature`        | string   | SHA-256 of render-relevant `config`; drives export reuse (see `05-export.md`) |
| `errorMessage`            | string   | set when failed                         |
| `createdAt` / `updatedAt` | datetime |                                         |

Rendered files are stored in the **export artifacts** Appwrite Storage bucket (`storageFileId`), not in the row body. A completed export for an unchanged project can be re-downloaded for free (see `05-export.md`).

## Resetting dev data

When the poster schema changes without a migration script (e.g. moving from
`project_elements` to `projects.config`), reset the dev database manually:

1. In Appwrite Console for `mappy_stars_dev` (and prod if needed):
   - Delete all rows in `projects` (and legacy `project_elements` if it still exists).
   - Delete the `project_elements` table if present.
   - Optionally remove obsolete `poster*` columns on `projects` (code no longer reads them).
2. Locally: `npm run appwrite -- bootstrap` — ensures the `config` column exists.
3. Recreate test projects through the UI.

## Appwrite Auth boundary

Appwrite Account is shared across dev and prod. Environment-specific `users` rows store only
Mappy Stars profile and billing fields and use the same `$id` as the Account user.

All table access goes through server-side API routes with the API key; `rowSecurity` is
disabled on tables (defense in depth via server-only access, same as the old RLS `USING false`
pattern).
