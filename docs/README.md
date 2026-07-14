# Mappy Stars — developer documentation

Internal reference for the Next.js app in `projects/mappy-stars`. Each file focuses on one
subsystem; start with the areas you are changing.

| Doc | Topic |
| --- | --- |
| [01-authentication.md](01-authentication.md) | Email OTP, Google OAuth, sessions, Appwrite Console setup |
| [02-database.md](02-database.md) | Appwrite TablesDB schema, bootstrap, repositories |
| [03-editor-state.md](03-editor-state.md) | Poster document model, reducer, autosave, editor-state API |
| [04-star-map-rendering.md](04-star-map-rendering.md) | Celestial.js star-map SVG pipeline |
| [05-export.md](05-export.md) | PNG/PDF export jobs, credits, background render |
| [06-projects-and-guests.md](06-projects-and-guests.md) | Owned/guest project CRUD, claim flow, list cache |
| [07-user-images.md](07-user-images.md) | User image gallery, Storage layout, upload limits |
| [08-billing.md](08-billing.md) | Credits, Plus tier, Freemius checkout & webhooks |
| [09-project-thumbnails.md](09-project-thumbnails.md) | Project card WebP previews |
| [10-contact-notifications.md](10-contact-notifications.md) | Contact form, Telegram / Resend delivery |
| [11-http-infrastructure.md](11-http-infrastructure.md) | Errors, validation, rate limits, API client |
| [12-frontend-ui.md](12-frontend-ui.md) | App Router pages, editor shell, widgets layout |
| [13-i18n-theming.md](13-i18n-theming.md) | Theme tokens, English-only UI note |
| [14-configuration-deployment.md](14-configuration-deployment.md) | Env vars, Docker, `next.config.ts`, proxy |
| [15-freemius-setup.md](15-freemius-setup.md) | Freemius product & webhook manual setup |
| [16-frame-engine.md](16-frame-engine.md) | Nine-slice `canvas-frame` assets & rendering |
| [17-project-templates.md](17-project-templates.md) | Curated starter templates, admin workflow, cloning |

## Conventions

- **Key files** sections at the top of each doc point to the source of truth in `src/`.
- Database changes: run `npm run appwrite -- bootstrap` per environment after pulling schema updates.
- Auth email HTML template: [appwrite-otp-session-template.html](appwrite-otp-session-template.html).

## Quick map

```
Browser ──► /api/* (Next.js routes)
              ├── Appwrite Account (auth, sessions)
              ├── TablesDB (users, projects, templates, …)
              └── Storage (user images, thumbs, export artifacts)

Editor ──► useReducer + autosave PUT ──► projects.config (JSON)
Export ──► POST job ──► background SVG render ──► Storage artifact
Templates ──► admin snapshots project ──► public list ──► clone on create
```
