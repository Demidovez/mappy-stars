# Mappy Stars

**Mappy Stars** is a web application for creating personalized star‑map posters. The user picks a date, time, and location (for example, a birthday, a wedding, or another meaningful moment), and the app renders the night sky exactly as it looked at that moment over that point on Earth. The map can then be styled into a poster with text, coordinates, frames, and custom images, and exported to **PNG** or **PDF** for printing.

This is one of the "projects" (standalone projects) inside the [shoomit](../../README.md) repository and is included as a git submodule.

> 📚 Detailed technical documentation lives in the [`docs/`](docs/) folder — one file per key aspect of the service (auth, data model, the star-map renderer, export, and more).

---

## Features

- **Poster editor** with a layered structure and an inspector panel:
  - the `star-map` element with configurable rings, grid, constellations, object labels, etc.;
  - text, date, coordinates, divider (`divider`), and canvas frame (`canvas-frame`);
  - custom images (`image`) from the user's personal gallery.
- **Drag & drop** reordering of layers and elements (`@dnd-kit`).
- **Autosave** of editor changes with a configurable debounce.
- **Guest projects** — you can start building a poster without registering and then "claim" the project into your account after signing in.
- **User image gallery** — upload your own images (stored in a private Appwrite Storage bucket).
- **Export** of the finished poster to PNG (via `@resvg/resvg-js`) and PDF (via `pdf-lib`) as background jobs with polling and download; gated by **credits** (see [`docs/08-billing.md`](docs/08-billing.md)).
- **Authentication** via passwordless Email OTP and Google OAuth (server-side Appwrite Account); the browser uses `/api/auth/*` only.
- **Billing**: credit balance for exports; **Plus** one-time upgrade and top-ups via **Freemius** (or `mock` provider in dev). See [`docs/08-billing.md`](docs/08-billing.md) and [`docs/14-freemius-setup.md`](docs/14-freemius-setup.md).
- **Light and dark themes** (`next-themes`).
- **Contact form** and notifications (Telegram + Resend).

---

## Tech stack

| Layer         | Technologies                                                                                    |
| ------------- | ----------------------------------------------------------------------------------------------- |
| Framework     | Next.js 16 (App Router, `output: "standalone"`), React 19, TypeScript                           |
| UI            | Tailwind CSS 4, shadcn/ui on top of Radix UI, `lucide-react`, `sonner`, `lottie-react`          |
| State / DnD   | `@dnd-kit/*`                                                                                    |
| Backend       | Next.js API Routes (monolith), Appwrite TablesDB (`node-appwrite`)                              |
| Auth / files  | Appwrite Account, private Appwrite Storage buckets                                              |
| Validation    | `zod`                                                                                           |
| Map rendering | Vendored d3‑celestial engine (`star-map-assets`), `jsdom` + `canvas`, "skeleton" SVG generation |
| Export        | `@resvg/resvg-js` (PNG), `pdf-lib` (PDF)                                                        |
| Observability | Sentry (`@sentry/nextjs`), Umami analytics                                                      |
| Code quality  | ESLint, Prettier, Vitest, `tsc --noEmit`                                                        |

---

## Architecture

The code follows **Feature‑Sliced Design** principles (the `src/` directory):

- `src/app` — App Router pages (landing, projects, terms/privacy) and all API routes (`src/app/api/**`).
- `src/widgets` — large UI blocks: the editor (`editor`), projects list (`page-projects`), workspace shell (`workspace`), auth modal (`auth-modal`), marketing header, legal pages.
- `src/features` — user scenarios: saving/exporting a project (`save-project`), the image gallery (`user-image-gallery`).
- `src/entities` — domain entities: user/auth, project/editor.
- `src/shared` — reusable UI (shadcn), the client API, utilities, security headers.
- `src/server` — the monolith's server logic:
  - `server/modules/*` — business services (auth, projects, editor, export, billing, credits, user-images, contact, notifications, users, map-theme) with `zod` schemas;
  - `server/db` — row types, table ids, and Appwrite repositories;
  - `server/appwrite` — server Appwrite clients and env config;
  - `server/http` — shared route helpers (auth, errors, rate-limit, validation, uuid);
  - `server/star-map` — star‑map rendering (layer contract, full→skeleton, render);
  - `server/auth`, `server/config`, `server/lib`.
- `src/proxy.ts` — Next.js 16 proxy: `Cache-Control` for marketing routes (`/`, `/privacy`, `/terms`, `/llms.txt`, `/sitemap.xml`, `/robots.txt`).

### Data model (Appwrite TablesDB)

Core tables: `users`, `projects` (poster document in `config` JSON), `user_images`, `export_jobs`, `subscriptions`, `credit_transactions`, `payments`. Enums: project element types and subscription tiers.

> Mappy Stars uses a shared self-hosted Appwrite instance with isolated databases per environment: `mappy_stars_dev` for local development and `mappy_stars_prod` for production. Appwrite Account users are shared; app profiles are environment-specific.

After a schema change that removes legacy tables (e.g. `project_elements`), reset dev data manually — see [`docs/02-database.md`](docs/02-database.md#resetting-dev-data).

### Star‑map engine

The `star-map-assets/` directory contains the vendored engine and data:

- `data/` — astronomical catalogs (stars, constellations, borders, the Milky Way, DSOs, planets, object names, time zones);
- `engine/`, `lib/` — ported d3‑celestial and d3 code.

Rendering runs **in‑process** in Node.js: the engine executes inside a `jsdom` environment with a canvas context and produces an SVG with stable layer ids (the contract lives in `src/server/star-map/contract.ts`), which is then rasterized to PNG or embedded into a PDF.

---

## Configuration (environment variables)

The full list is in [`.env.example`](.env.example). Key ones:

| Variable                                       | Purpose                                                    |
| ---------------------------------------------- | ---------------------------------------------------------- |
| `APPWRITE_ENDPOINT`                            | Appwrite API URL (server-only)                             |
| `APPWRITE_PROJECT_ID`                          | Appwrite project id (server-only)                          |
| `APPWRITE_API_KEY`                             | server-only API key                                        |
| `APPWRITE_DATABASE_ID`                         | TablesDB database (`mappy_stars_dev` / `mappy_stars_prod`) |
| `APPWRITE_STORAGE_BUCKET`                      | private user image bucket                                  |
| `NEXT_PUBLIC_API_URL`                          | client‑side API base (empty = relative `/api`)             |
| `NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS` | editor autosave persist delay after quiet period           |
| `EXPORT_MAX_WIDTH`, `EXPORT_MAX_HEIGHT`        | export size limits (px)                                    |
| `STAR_MAP_ASSETS_DIR`                          | override for the map engine assets path                    |
| `PAYMENT_PROVIDER`                             | `mock` (dev) or `freemius` (production checkout)           |
| `SITE_URL`                                     | canonical URL for OG, sitemap, OAuth redirects             |

---

## Running

### Local (development)

```bash
npm install
cp .env.example .env        # fill in Appwrite endpoint, project id, API key, database, bucket
npm run appwrite -- bootstrap  # creates tables in mappy_stars_dev and mappy_stars_prod
npm run dev                 # dev server at http://localhost:4000
```

Useful scripts:

```bash
npm run build      # next build
npm run start      # production server
npm run lint       # eslint --max-warnings 0
npm run typecheck  # tsc --noEmit
npm run test       # vitest run
npm run appwrite -- bootstrap  # idempotent TablesDB setup
```

### Docker

The project is packaged as a **single‑container monolith** connected to shared self-hosted Appwrite ([`docker-compose.yml`](docker-compose.yml)):

```bash
APPWRITE_ENDPOINT=... APPWRITE_PROJECT_ID=mappy-stars APPWRITE_API_KEY=... APPWRITE_DATABASE_ID=mappy_stars_prod APPWRITE_STORAGE_BUCKET=mappy-stars-prod-user-images docker compose up --build
```

The app comes up on port `3000`; database rows live in Appwrite TablesDB and uploaded images live in Appwrite Storage.

---

## API (overview)

All endpoints live under `/api`:

- **Auth**: `auth/otp/send`, `auth/otp/verify`, `auth/oauth/google`, `auth/oauth/callback`, `auth/logout`, `auth/refresh`, `auth/me`, `auth/profile`
- **Projects**: `projects`, `projects/[projectId]`, `projects/[projectId]/editor-state`, `projects/[projectId]/star-map` (+ `/preview`)
- **Guest projects**: `projects/guest`, `projects/guest/[projectId]/editor-state`, `projects/guest/[projectId]/claim`
- **User images**: `user-images`, `user-images/[id]`, `user-images/[id]/file`, `user-images/[id]/thumb`
- **Export**: `exports/projects/[projectId]/jobs` (returns `202`), `exports/jobs/[jobId]`, `exports/jobs/[jobId]/download`
- **Billing**: `billing/me`, `billing/pricing`, `billing/checkout`, `billing/sync`, `billing/webhooks/freemius`
- **Other**: `contact`, `health`
