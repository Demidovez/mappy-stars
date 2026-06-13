# Data model

PostgreSQL is provided by the shared self-hosted **Supabase** instance and accessed through
**Drizzle ORM** with the `postgres.js` driver. Application tables are isolated by schema:
`mappy_stars_dev` for local development and `mappy_stars_prod` for production. The runtime
schema is selected with `DB_SCHEMA`.

Key files: `src/server/db/schema.ts`, `src/server/db/index.ts`, `drizzle.config.ts`,
`src/server/modules/common/enums.ts`.

> Do not use `public` for project tables. Future projects should follow the same naming
> convention: `{project_slug}_{env}` for Postgres schemas.

## Connection pool (`db/index.ts`)

A single `postgres.js` pool (`max: 10`, `prepare: false`) is created lazily on first use
and cached on `globalThis` so Next.js dev hot-reloads don't leak pools. Lazy init also lets
`next build` run without `DATABASE_URL`. The exported `db` is a `Proxy` that forwards to the
lazily-created Drizzle instance (binding methods so `this` stays correct).

## drizzle-kit config

```ts
{ dialect: "postgresql", schema: "./src/server/db/schema.ts", out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" }, verbose: true, strict: true }
```

The initial SQL migration creates both `mappy_stars_dev` and `mappy_stars_prod`, plus the
private Storage buckets used by those environments.

## Enums

Three Postgres enum types live inside the selected app schema. The TS constants live in
`common/enums.ts`.

- `project_elements_type_enum`: `star-map`, `date`, `divider`, `text`, `coordinates`,
  `canvas-frame`, `image`
- `subscriptions_tier_enum`: `FREE`, `PLUS`, `PRO`
- `users_subscription_tier_enum`: `FREE`, `PLUS`, `PRO`

## Tables

### `users`

| Column                      | Type        | Notes                      |
| --------------------------- | ----------- | -------------------------- |
| `id`                        | uuid PK     | references `auth.users.id` |
| `email`                     | varchar     | **unique**                 |
| `display_name`              | varchar     | nullable                   |
| `subscription_tier`         | enum        | default `FREE`             |
| `credits`                   | integer     | default `0`                |
| `promo_code_activated_at`   | timestamptz | nullable                   |
| `created_at` / `updated_at` | timestamptz | default `now()`            |

### `projects`

| Column                              | Type        | Notes                                                                 |
| ----------------------------------- | ----------- | --------------------------------------------------------------------- |
| `id`                                | uuid PK     | default `gen_random_uuid()`                                           |
| `name`                              | varchar     |                                                                       |
| `description`                       | text        | nullable                                                              |
| `poster_width` / `poster_height`    | integer     | default `3508` / `4961` (A3 portrait @ 300dpi)                        |
| `background_color`                  | varchar     | default `#0f172a`                                                     |
| `poster_background_user_image_id`   | uuid        | nullable → `user_images.id`                                           |
| `poster_background_object_fit`      | varchar(16) | default `cover`                                                       |
| `poster_background_object_position` | varchar(24) | default `center`                                                      |
| `poster_background_image_visible`   | boolean     | default `true`                                                        |
| `owner_id`                          | uuid        | nullable → `users.id` (**ON DELETE CASCADE**); `null` = guest project |
| `guest_token_hash`                  | varchar(64) | nullable — SHA-256 hex of the guest token                             |
| `guest_token_expires_at`            | timestamptz | nullable                                                              |
| `created_at` / `updated_at`         | timestamptz |                                                                       |

### `project_elements`

| Column                                      | Type             | Notes                                                                  |
| ------------------------------------------- | ---------------- | ---------------------------------------------------------------------- |
| `id`                                        | uuid PK          |                                                                        |
| `project_id`                                | uuid             | → `projects.id` (**CASCADE**)                                          |
| `type`                                      | enum             | element type                                                           |
| `name`                                      | varchar          |                                                                        |
| `layer_order`                               | integer          | z-order, default `0`                                                   |
| `x` / `y` / `width` / `height` / `rotation` | double precision | default `0`                                                            |
| `locked`                                    | boolean          | default `false`                                                        |
| `visible`                                   | boolean          | default `true`                                                         |
| `config`                                    | jsonb            | default `{}`, typed `Record<string, unknown>` — type-specific settings |

### `user_images`

| Column                      | Type         | Notes                              |
| --------------------------- | ------------ | ---------------------------------- |
| `id`                        | uuid PK      |                                    |
| `user_id`                   | uuid         | → `users.id` (**CASCADE**)         |
| `display_name`              | varchar(255) | sanitized label                    |
| `storage_file_name`         | varchar(255) | Supabase Storage object path       |
| `mime_type`                 | varchar(127) |                                    |
| `size_bytes`                | integer      |                                    |
| `width_px` / `height_px`    | integer      | nullable (not currently populated) |
| `created_at` / `updated_at` | timestamptz  |                                    |

### `export_jobs`

| Column                      | Type        | Notes                                         |
| --------------------------- | ----------- | --------------------------------------------- |
| `id`                        | uuid PK     |                                               |
| `project_id`                | uuid        | → `projects.id` (**CASCADE**)                 |
| `user_id`                   | uuid        | → `users.id` (**CASCADE**)                    |
| `format`                    | varchar     | `png` / `pdf`                                 |
| `status`                    | varchar     | default `processing` → `completed` / `failed` |
| `file_name` / `mime_type`   | varchar     | nullable until done                           |
| `payload_base64`            | text        | nullable — the rendered file, base64          |
| `error_message`             | text        | nullable                                      |
| `created_at` / `updated_at` | timestamptz |                                               |

### `subscriptions`

| Column       | Type        | Notes                      |
| ------------ | ----------- | -------------------------- |
| `id`         | uuid PK     |                            |
| `user_id`    | uuid        | → `users.id` (**CASCADE**) |
| `tier`       | enum        |                            |
| `status`     | varchar     | default `active`           |
| `source`     | varchar     | default `promo_code`       |
| `promo_code` | varchar     | nullable                   |
| `started_at` | timestamptz | default `now()`            |
| `ended_at`   | timestamptz | nullable                   |
| `created_at` | timestamptz |                            |

## Relations & cascades

Drizzle `relations` defined: `projects → many project_elements`, `projects → one owner
(users)`, and the inverse `project_elements → one project`. Deleting an auth user cascades
to the app profile, then to their projects, elements, images, export jobs, and subscriptions.

`$inferSelect` row types are exported per table (`UserRow`, `ProjectRow`,
`ProjectElementRow`, `UserImageRow`, `ExportJobRow`, `SubscriptionRow`, …).

## Supabase Auth boundary

`auth.users` is shared across the Supabase instance. The environment-specific `users` table
stores only Mappy Stars profile/billing fields and uses the same id as `auth.users.id`.

The app currently accesses tables from server-side API routes through Drizzle. The app
schemas are not intended to be exposed through Supabase Data API at this stage; RLS is
enabled as defense in depth.
