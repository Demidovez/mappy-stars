# Configuration & deployment

Mappy Stars ships as a self-contained Next.js standalone server plus PostgreSQL. The tricky
part is that the star-map renderer and exporter rely on **native modules and vendored assets
read at runtime via `fs`/dynamic `require`**, which the Next.js build tracer can't see — so
they're force-included.

Key files: `.env.example`, `next.config.ts`, `Dockerfile`, `docker-compose.yml`,
`tsconfig.json`, `eslint.config.js`.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (URL-encode special chars in the password) |
| `JWT_ACCESS_SECRET` | Access-token secret (dev fallback exists) |
| `JWT_REFRESH_SECRET` | Refresh-token secret — **required** |
| `NEXT_PUBLIC_API_URL` | Client API base; empty → same-origin `/api` |
| `NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS` | Persist delay after the quiet period (default 2) |
| `USER_UPLOADS_DIR` | Image upload root (per-user subdirs) |
| `EXPORT_MAX_WIDTH` / `EXPORT_MAX_HEIGHT` | Export size limits in px (default 100000) |
| `REFRESH_COOKIE_NAME` / `_SECURE` / `_SAME_SITE` | Refresh cookie overrides |
| `STAR_MAP_ASSETS_DIR` | Override the vendored asset path (default `<cwd>/star-map-assets`) |
| `FORCE_EDITOR_SAVE_FAILURE` | Test hook: editor-state PUT returns 503 |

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
   `node_modules/@resvg`. Runs as the non-root `node` user, `PORT=3000`, entry `node
   server.js`, with `USER_UPLOADS_DIR=/data/user-uploads`.

`docker-compose.yml` runs the app container + a `postgres:16` service, persisting `pgdata`
and `uploads` volumes. Provide `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`; point
`DATABASE_URL` at an existing Postgres to reuse data (the schema maps 1:1 — see
`02-database.md`).

## Tooling

- **tsconfig**: ES2022, `bundler` resolution, `strict: true`, path alias `@/* → ./src/*`.
- **eslint**: Next core-web-vitals + Prettier + `@conarti/eslint-plugin-feature-sliced`
  (enforces FSD layer/slice boundaries and public-API imports). `src/server/**` and
  `src/app/api/**` are exempt from FSD rules. Notable rules: `eqeqeq`, no `any`, consistent
  type imports, `T[]` array style, `no-console` (warn/error allowed).
- **Scripts**: `start:dev` (port 4000), `build`, `start`, `lint`, `typecheck`.
