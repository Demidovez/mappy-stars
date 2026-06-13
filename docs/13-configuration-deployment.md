# Configuration & deployment

Mappy Stars ships as a self-contained Next.js standalone server connected to a shared
self-hosted Supabase instance. The tricky part is that the star-map renderer and exporter
rely on **native modules and vendored assets read at runtime via `fs`/dynamic `require`**,
which the Next.js build tracer can't see — so they're force-included.

Key files: `.env.example`, `next.config.ts`, `Dockerfile`, `docker-compose.yml`,
`tsconfig.json`, `eslint.config.js`.

## Environment variables

| Variable                                       | Purpose                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------ |
| `DATABASE_URL`                                 | PostgreSQL connection string (URL-encode special chars in the password)  |
| `DB_SCHEMA`                                    | app schema (`mappy_stars_dev` locally, `mappy_stars_prod` in production) |
| `NEXT_PUBLIC_SUPABASE_URL`                     | Supabase API URL                                                         |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`         | browser-safe Supabase key                                                |
| `SUPABASE_SERVICE_ROLE_KEY`                    | server-only key for Storage operations                                   |
| `SUPABASE_STORAGE_BUCKET`                      | private user image bucket                                                |
| `NEXT_PUBLIC_API_URL`                          | Client API base; empty → same-origin `/api`                              |
| `NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS` | Persist delay after the quiet period (default 2)                         |
| `EXPORT_MAX_WIDTH` / `EXPORT_MAX_HEIGHT`       | Export size limits in px (default 100000)                                |
| `STAR_MAP_ASSETS_DIR`                          | Override the vendored asset path (default `<cwd>/star-map-assets`)       |
| `FORCE_EDITOR_SAVE_FAILURE`                    | Test hook: editor-state PUT returns 503                                  |

## `next.config.ts`

- `output: "standalone"` — self-contained server bundle.
- `serverExternalPackages`: `@resvg/resvg-js`, `pdf-lib`, `jsdom`, `canvas`, `@xmldom/xmldom`,
  `postgres` — native/CJS-heavy packages that must not be bundled.
- `outputFileTracingIncludes` — forces runtime assets into the standalone output because the
  tracer can't follow the renderer's dynamic `fs`/`require`:
  - `/api/projects/**` → `star-map-assets/**`, `node_modules/canvas/**`
  - `/api/exports/**` → `star-map-assets/**`, `node_modules/canvas/**`, `node_modules/@resvg/**`

## Docker

Multi-stage build on `node:20-bookworm-slim` (Debian 12 / libc 2.36, needed by the
`canvas`/`@resvg` native prebuilds):

1. **deps** — build toolchain + Cairo/Pango/JPEG/GIF/RSVG `-dev` headers, `npm ci`.
2. **builder** — copies source, sets `NEXT_PUBLIC_API_URL=""` (same-origin) and
   `NEXT_TELEMETRY_DISABLED=1`, runs `npm run build`.
3. **runner** — runtime libs only; copies `.next/standalone`, `.next/static`, `public`,
   `changelog.json`, and (belt-and-suspenders) `star-map-assets`, `node_modules/canvas`,
   `node_modules/@resvg`. Runs as the non-root `node` user, `PORT=3000`, entry
   `node server.js`.

`docker-compose.yml` runs only the app container. It expects `DATABASE_URL`, Supabase keys,
`DB_SCHEMA`, and `SUPABASE_STORAGE_BUCKET` to point at the shared Supabase instance. The
default production schema/bucket are `mappy_stars_prod` and `mappy-stars-prod-user-images`.

For local development, keep the app local but point it at the same remote Supabase using
`DB_SCHEMA=mappy_stars_dev` and `SUPABASE_STORAGE_BUCKET=mappy-stars-dev-user-images`.

## Tooling

- **tsconfig**: ES2022, `bundler` resolution, `strict: true`, path alias `@/* → ./src/*`.
- **eslint**: Next core-web-vitals + Prettier + perfectionist/sonarjs/import/unused-imports
  and type-aware `@typescript-eslint` rules. Notable rules: `eqeqeq`, no `any`, consistent
  type imports, `T[]` array style, `no-console` (warn/error allowed).
- **Scripts**: `start:dev` (port 4000), `build`, `start`, `lint`, `typecheck`.
