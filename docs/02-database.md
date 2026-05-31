# Data model

PostgreSQL accessed through **Drizzle ORM** with the `postgres.js` driver. The schema is
**hand-authored to map 1:1 onto tables originally created by TypeORM** (`synchronize:
true`), so an existing database can be reused without a data migration.

Key files: `src/server/db/schema.ts`, `src/server/db/index.ts`, `drizzle.config.ts`,
`src/server/modules/common/enums.ts`.

> ⚠️ Do **not** run `drizzle-kit push`/`generate` against an existing production DB — the
> schema mirrors the live TypeORM tables and regenerating risks data loss. For a brand-new
> database, create the schema with Drizzle. Column names are snake_case (TypeORM default).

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

## Enums

Three Postgres enum types (TypeORM created one per column even where values match). The TS
constants live in `common/enums.ts`.

- `project_elements_type_enum`: `star-map`, `date`, `divider`, `text`, `coordinates`,
  `canvas-frame`, `image`
- `subscriptions_tier_enum`: `FREE`, `PLUS`, `PRO`
- `users_subscription_tier_enum`: `FREE`, `PLUS`, `PRO`

## Tables

### `users`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | default `uuid_generate_v4()` |
| `email` | varchar | **unique** |
| `password_hash` | varchar | bcrypt hash |
| `display_name` | varchar | nullable |
| `subscription_tier` | enum | default `FREE` |
| `promo_code_activated_at` | timestamptz | nullable |
| `created_at` / `updated_at` | timestamptz | default `now()` |

### `refresh_tokens`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | the JWT `jti` (app-supplied, no DB default) |
| `user_id` | uuid | → `users.id` |
| `expires_at` | timestamptz | |

### `projects`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `name` | varchar | |
| `description` | text | nullable |
| `poster_width` / `poster_height` | integer | default `3508` / `4961` (A3 portrait @ 300dpi) |
| `background_color` | varchar | default `#0f172a` |
| `poster_background_user_image_id` | uuid | nullable → `user_images.id` |
| `poster_background_object_fit` | varchar(16) | default `cover` |
| `poster_background_object_position` | varchar(24) | default `center` |
| `poster_background_image_visible` | boolean | default `true` |
| `owner_id` | uuid | nullable → `users.id` (**ON DELETE CASCADE**); `null` = guest project |
| `guest_token_hash` | varchar(64) | nullable — SHA-256 hex of the guest token |
| `guest_token_expires_at` | timestamptz | nullable |
| `created_at` / `updated_at` | timestamptz | |

### `project_elements`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `project_id` | uuid | → `projects.id` (**CASCADE**) |
| `type` | enum | element type |
| `name` | varchar | |
| `layer_order` | integer | z-order, default `0` |
| `x` / `y` / `width` / `height` / `rotation` | double precision | default `0` |
| `locked` | boolean | default `false` |
| `visible` | boolean | default `true` |
| `config` | jsonb | default `{}`, typed `Record<string, unknown>` — type-specific settings |

### `user_images`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid | → `users.id` (**CASCADE**) |
| `display_name` | varchar(255) | sanitized label |
| `storage_file_name` | varchar(255) | actual filename on disk |
| `mime_type` | varchar(127) | |
| `size_bytes` | integer | |
| `width_px` / `height_px` | integer | nullable (not currently populated) |
| `created_at` / `updated_at` | timestamptz | |

### `export_jobs`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `project_id` | uuid | → `projects.id` (**CASCADE**) |
| `user_id` | uuid | → `users.id` (**CASCADE**) |
| `format` | varchar | `png` / `pdf` |
| `status` | varchar | default `processing` → `completed` / `failed` |
| `file_name` / `mime_type` | varchar | nullable until done |
| `payload_base64` | text | nullable — the rendered file, base64 |
| `error_message` | text | nullable |
| `created_at` / `updated_at` | timestamptz | |

### `subscriptions`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid | → `users.id` (**CASCADE**) |
| `tier` | enum | |
| `status` | varchar | default `active` |
| `source` | varchar | default `promo_code` |
| `promo_code` | varchar | nullable |
| `started_at` | timestamptz | default `now()` |
| `ended_at` | timestamptz | nullable |
| `created_at` | timestamptz | |

## Relations & cascades

Drizzle `relations` defined: `projects → many project_elements`, `projects → one owner
(users)`, and the inverse `project_elements → one project`. Deleting a user cascades to
their projects, elements, images, export jobs, and subscriptions.

`$inferSelect` row types are exported per table (`UserRow`, `ProjectRow`,
`ProjectElementRow`, `UserImageRow`, `ExportJobRow`, `SubscriptionRow`, …).
