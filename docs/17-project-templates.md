# Project templates

Curated **starter posters** admins publish from their own projects. Visitors browse enabled
templates on the landing page and signed-in users can spawn a new owned project from any
template. Each clone gets fresh element ids and has private image references stripped so it
does not point at another user's gallery files.

Key files:

- Service: `src/server/modules/project-templates/{project-templates-service,template-config,template-thumb-service,serializers,schemas}.ts`
- Repository: `src/server/db/repositories/project-templates.ts`
- Public routes: `src/app/api/project-templates/route.ts`,
  `…/[templateId]/thumb/route.ts`, `…/[templateId]/projects/route.ts`
- Admin routes: `src/app/api/admin/project-templates/route.ts`,
  `…/admin/project-templates/[templateId]/route.ts`
- Client API: `src/shared/api/client.ts` (`listProjectTemplates`, `createProjectFromTemplate`, admin CRUD)
- UI: `src/widgets/page-home/sections/ResourcesSection.tsx` (landing carousel),
  `src/widgets/page-projects/{TemplatesPickerDialog,ProjectTemplateDialog}.tsx`,
  `src/widgets/page-projects/hooks/{useProjectsListCreateFromTemplate,useProjectsListTemplateActions}.ts`
- Admin gate: `src/server/modules/auth/admin.ts`, `src/shared/lib/is-admin.ts`

See also: [02-database.md](02-database.md) (`project_templates` table), [06-projects-and-guests.md](06-projects-and-guests.md) (quota & delete cascade).

## Data model (`project_templates`)

| Column (camelCase)        | Type     | Notes |
| ------------------------- | -------- | ----- |
| `sourceProjectId`         | string   | Admin's source project; **unique** per database |
| `name`                    | string   | Public title (max 120) |
| `description`             | longtext | Shown on cards/carousel (max 2000) |
| `config`                  | longtext | Frozen `ProjectConfig` JSON snapshot |
| `disabled`                | boolean  | Hidden from public list when `true` |
| `thumbStorageFileId`      | string   | WebP preview in Storage (optional until first render) |
| `sortOrder`               | integer  | Ascending order in `listEnabled()` |
| `createdAt` / `updatedAt` | datetime | |

Bootstrap: `npm run appwrite -- bootstrap` (table `project_templates` in `scripts/appwrite-bootstrap.mjs`).

## Admin workflow

Only the user whose Appwrite Account `$id` matches `ADMIN_USER_ID` (server) may call admin
routes. The client shows template actions when `NEXT_PUBLIC_ADMIN_USER_ID` matches the signed-in
user (`useIsAdmin()`).

1. Open `/projects`, pick a project → card menu → **Set as Template** (or **Update Template** if one already exists for that `sourceProjectId`).
2. `ProjectTemplateDialog` collects `name` and `description` (both required). Update mode also exposes a **Disabled** toggle and **Remove template**.
3. **Create** (`POST /api/admin/project-templates`) snapshots the live `config` from the source project, assigns the next `sortOrder`, renders a thumb, and stores the row. One template per source project (`PROJECT_TEMPLATE_ALREADY_EXISTS` on duplicate).
4. **Update** (`PATCH /api/admin/project-templates/[id]`) re-reads the **current** source project `config` (so the frozen snapshot stays in sync with the admin's poster), updates metadata/`disabled`, and regenerates the thumb.
5. **Delete** (`DELETE /api/admin/project-templates/[id]`) removes the row and its thumb file from Storage.

Deleting the **source project** (`DELETE /api/projects/[id]`) also removes any template that referenced it (`deleteTemplateBySourceProjectId` in `projects-service.ts`).

## Public API

| Method / route | Auth | Notes |
| -------------- | ---- | ----- |
| `GET /api/project-templates` | none | Enabled templates only, sorted by `sortOrder`. Returns `ProjectTemplateSummary[]` (`id`, `name`, `description`, `thumbUrl`). |
| `GET /api/project-templates/[id]/thumb` | none | WebP stream. `Cache-Control: public, max-age=86400`. ETag `W/"template-thumb-{id}-{updatedAt}"`. |
| `POST /api/project-templates/[id]/projects` | session | Creates owned project from template. Body `{}`. Returns full `EditorProject`. Subject to **FREE tier project quota** (`PROJECT_QUOTA_EXCEEDED`). |

Admin list/create/update/delete: `/api/admin/project-templates` — all require `getAuthUser` + `assertAdmin`.

## Cloning semantics (`template-config.ts`)

`buildProjectConfigFromTemplate` runs before insert:

1. `sanitizeTemplateConfigForNewOwner` — clears `config.background.imageId`; resets `image` elements' `userImageId`; replaces user-uploaded divider custom shapes with the default builtin source.
2. `cloneElementsWithNewIds` — new UUID per element so the clone is an independent document.

New projects are named `"Untitled poster"`, start with empty thumb fields, and schedule a project-card thumb refresh like a blank create.

## Thumbnails

Template thumbs reuse the project thumb renderer (`renderProjectThumbPng` → sharp WebP). The
template row is mapped to a synthetic `ProjectRow` (using the admin's `ownerId` only for
resolving user-image assets still referenced in the snapshot). Files live in the same Storage
bucket as user images (`APPWRITE_STORAGE_BUCKET`), uploaded as `templates/{templateId}.webp`.

## Client surfaces

| Surface | Behavior |
| ------- | -------- |
| Landing `#examples` | `ResourcesSection` loads `GET /api/project-templates` via React Query (`queryKeys.projectTemplates`). Carousel hidden while loading or when the list is empty. Card click → auth modal if signed out → `createProjectFromTemplate` → editor. **Templates always create owned projects** (no guest path). |
| `/projects` header | **New from Template** opens `TemplatesPickerDialog` (grid of thumbs). Same create flow + quota / Plus upgrade handling as blank create. |
| Project card menu (admin) | **Set as Template** / **Update Template** → `ProjectTemplateDialog`. |

React Query keys: `queryKeys.projectTemplates`, `queryKeys.adminProjectTemplates`. Admin saves invalidate both.

## Error codes

Defined in `src/shared/lib/error-codes.ts`: `PROJECT_TEMPLATE_NOT_FOUND`, `PROJECT_TEMPLATE_ALREADY_EXISTS`. User-facing copy in `error-messages.ts`.
