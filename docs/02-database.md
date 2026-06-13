# Data model

Application data is stored in **Appwrite TablesDB** on the shared self-hosted Appwrite
instance (`https://appwrite.shoomit.com/v1`, project `mappy-stars`). Two databases isolate
environments: `mappy_stars_dev` for local development and `mappy_stars_prod` for production.
The runtime database is selected with `APPWRITE_DATABASE_ID`.

Key files: `src/server/db/types.ts`, `src/server/db/tables.ts`,
`src/server/db/repositories/*`, `src/server/appwrite/config.ts`,
`scripts/appwrite-bootstrap.mjs`, `src/server/modules/common/enums.ts`.

> Do not put project tables in a shared catch-all database. Future projects should follow the
> same naming convention: `{project_slug}_{env}` for Appwrite database ids.

## Bootstrap

Run once per environment (or in CI) to create tables and columns idempotently:

```bash
npm run appwrite:bootstrap
```

Requires `NEXT_PUBLIC_APPWRITE_ENDPOINT`, `NEXT_PUBLIC_APPWRITE_PROJECT_ID`, and
`APPWRITE_API_KEY` with `databases.*`, `users.*`, and `files.*` scopes.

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
- Subscription tiers: `FREE`, `PLUS`, `PRO`

## Tables

Eight tables exist in each database:

| Table                 | Purpose                                      |
| --------------------- | -------------------------------------------- |
| `users`               | App profile, credits, subscription tier      |
| `projects`            | Poster metadata, guest token fields          |
| `project_elements`    | Layered editor elements with JSON `config`   |
| `user_images`         | Gallery metadata (`storageFileId` → Storage) |
| `export_jobs`         | PNG/PDF export job state and payload         |
| `subscriptions`       | Subscription history                         |
| `credit_transactions` | Append-only credits ledger                   |
| `payments`            | Payment records                              |

### `users`

| Column (camelCase)        | Type     | Notes                          |
| ------------------------- | -------- | ------------------------------ |
| `$id`                     | string   | same as Appwrite Account `$id` |
| `email`                   | string   | unique per database            |
| `displayName`             | string   | optional                       |
| `subscriptionTier`        | enum     | `FREE` / `PLUS` / `PRO`        |
| `credits`                 | integer  |                                |
| `promoCodeActivatedAt`    | datetime | optional                       |
| `createdAt` / `updatedAt` | datetime |                                |

### `projects`

Poster dimensions default to A3 portrait @ 300dpi (`3508` × `4961`) in application code.
`ownerId` null means a guest project. `guestTokenHash` stores SHA-256 hex of the guest token.

### `project_elements`

`config` is a longtext JSON blob with type-specific settings. `layerOrder`, geometry, and
visibility flags are separate columns.

### `user_images`

`storageFileId` references a file in the environment-specific Storage bucket
(`APPWRITE_STORAGE_BUCKET`). Layout on disk: `{userId}/{randomId}.{ext}`.

### `export_jobs`

`payloadBase64` holds the rendered file when `status` is `completed`.

## Appwrite Auth boundary

Appwrite Account is shared across dev and prod. Environment-specific `users` rows store only
Mappy Stars profile and billing fields and use the same `$id` as the Account user.

All table access goes through server-side API routes with the API key; `rowSecurity` is
disabled on tables (defense in depth via server-only access, same as the old RLS `USING false`
pattern).
