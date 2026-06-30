# Configuration & deployment

Mappy Stars ships as a self-contained Next.js standalone server connected to a shared
self-hosted Appwrite instance. The tricky part is that the star-map renderer and exporter
rely on **native modules and vendored assets read at runtime via `fs`/dynamic `require`**,
which the Next.js build tracer can't see — so they're force-included.

Key files: `.env.example`, `next.config.ts`, `Dockerfile`, `docker-compose.yml`,
`tsconfig.json`, `eslint.config.js`, `scripts/appwrite.mjs`.

## Environment variables

| Variable                                       | Purpose                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| `APPWRITE_ENDPOINT`                            | Appwrite API URL (e.g. `https://appwrite.shoomit.com/v1`)                 |
| `APPWRITE_PROJECT_ID`                          | Appwrite project id (`mappy-stars`)                                       |
| `APPWRITE_API_KEY`                             | server-only key (`databases.*`, `users.*`, `files.*`)                     |
| `APPWRITE_DATABASE_ID`                         | TablesDB database (`mappy_stars_dev` locally, `mappy_stars_prod` in prod) |
| `APPWRITE_STORAGE_BUCKET`                      | private user image bucket                                                 |
| `NEXT_PUBLIC_API_URL`                          | Client API base; empty → same-origin `/api`                               |
| `NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS` | Persist delay after the quiet period (default 2)                          |
| `EXPORT_MAX_WIDTH` / `EXPORT_MAX_HEIGHT`       | Export size limits in px (default 100000)                                 |
| `CREDITS_EXPORT_COST`                          | Credits debited per poster export (default 200)                           |
| `STAR_MAP_ASSETS_DIR`                          | Override the vendored asset path (default `<cwd>/star-map-assets`)        |
| `FORCE_EDITOR_SAVE_FAILURE`                    | Test hook: editor-state PUT returns 503                                   |

## Appwrite bootstrap

Before first run (or in CI), create tables in both databases:

```bash
npm run appwrite -- bootstrap
```

One-off migrations (e.g. `drop-project-description`) use the same entrypoint: `npm run appwrite -- <command>`.

## `next.config.ts`

- `output: "standalone"` — self-contained server bundle.
- `serverExternalPackages`: `@resvg/resvg-js`, `pdf-lib`, `jsdom`, `canvas`, `@xmldom/xmldom`,
  `node-appwrite` — native/CJS-heavy packages that must not be bundled.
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

`docker-compose.yml` runs only the app container. It expects Appwrite endpoint, project id,
API key, `APPWRITE_DATABASE_ID`, and `APPWRITE_STORAGE_BUCKET` to point at the shared
Appwrite instance. Defaults are `mappy_stars_prod` and `mappy-stars-prod-user-images`.

For local development, keep the app local but point it at the same remote Appwrite using
`APPWRITE_DATABASE_ID=mappy_stars_dev` and `APPWRITE_STORAGE_BUCKET=mappy-stars-dev-user-images`.

## Tooling

- **tsconfig**: ES2022, `bundler` resolution, `strict: true`, path alias `@/* → ./src/*`.
- **eslint**: Next core-web-vitals + Prettier + perfectionist/sonarjs/import/unused-imports
  and type-aware `@typescript-eslint` rules. Notable rules: `eqeqeq`, no `any`, consistent
  type imports, `T[]` array style, `no-console` (warn/error allowed).
- **Scripts**: `start:dev` (port 4000), `build`, `start`, `lint`, `typecheck`, `appwrite` (TablesDB CLI).
