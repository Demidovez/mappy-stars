# Projects & the guest flow

Projects are the top-level documents. A signed-in user owns their projects; an anonymous
visitor can create and edit a **guest project** identified by a secret token, then **claim**
it into their account after signing up.

Key files:

- `src/server/modules/projects/{projects-service,schemas,projects-limits}.ts`
- Owned routes: `src/app/api/projects/route.ts`, `src/app/api/projects/[projectId]/route.ts`
- Guest routes: `src/app/api/projects/guest/route.ts`,
  `…/guest/[projectId]/editor-state/route.ts`, `…/guest/[projectId]/claim/route.ts`
- Client token storage: `src/shared/lib/guest-project-token.ts`
- Projects list UI: `src/widgets/page-projects/ProjectsListContent.tsx`, `src/shared/lib/projects-list-cache.ts`

## Owned project CRUD

| Method / route              | Service                 | Notes                                                                                                                                                              |
| --------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST /api/projects`        | `createForUser`         | Body `{ name? }` (max 120). Seeds default canvas (3508×4961, `#0f172a`) + starter elements. **FREE tier: max 1 project** (`PROJECT_QUOTA_EXCEEDED` when exceeded). |
| `GET /api/projects`         | `listForUser`           | Array of `ProjectSummary` (incl. `elementCount`), newest first.                                                                                                    |
| `GET /api/projects/[id]`    | `getProjectSummary`     | Ownership-checked (`404` otherwise).                                                                                                                               |
| `PATCH /api/projects/[id]`  | `updateProjectMetadata` | Name/poster fields; normalized; can replace the element set.                                                                                                       |
| `DELETE /api/projects/[id]` | `removeProject`         | Deletes linked `project_templates` row (if any), thumb/export artifacts, then the project row. Returns `{ success: true }`.                                        |

The full poster document (with elements) is read/written through the editor-state endpoints
documented in `03-editor-state.md`.

**Create from template:** `POST /api/project-templates/[templateId]/projects` clones a curated
snapshot into a new owned project (fresh element ids, gallery refs stripped). See
`17-project-templates.md`.

**Client list cache:** `projects-list-cache.ts` mirrors the last fetched project list in `sessionStorage` per user id so `/projects` can paint immediately on return navigation.

## Guest projects

A guest project is a row with **`ownerId = null`** plus a hashed token.

**Creation** — `POST /api/projects/guest` (no auth). `createGuestProject` generates a plain
token `randomBytes(32).toString("base64url")`, stores **only its SHA-256 hex** in
`guestTokenHash`, sets `guestTokenExpiresAt = now + 30 days`
(`GUEST_PROJECT_TOKEN_TTL_DAYS`), and returns the editor state **plus the plain
`guestToken`** (shown once).

**Access** — guest editor-state requests pass the token in the `X-Guest-Token` header.
`assertGuestProject(projectId, token)` validates that the project is unclaimed
(`ownerId IS NULL`), not expired, and that a **timing-safe** hash comparison matches.
Invalid/expired → `403`; missing → `404`.

- `GET /api/projects/guest/[id]/editor-state` → `getGuestEditorState`.
- `PUT /api/projects/guest/[id]/editor-state` → `updateGuestEditorState` (same normalization
  and atomic element replacement as the owned path). Honors the
  `FORCE_EDITOR_SAVE_FAILURE=true` test hook (returns `503`).

**Claim** — `POST /api/projects/guest/[id]/claim` (authenticated), body `{ guestToken }`
(min 32 chars). `claimGuestProject` re-validates the token, then sets `ownerId = userId`
and clears `guestTokenHash` / `guestTokenExpiresAt`. After claiming, the guest token no
longer grants access (the project is now owned).

Expired unclaimed guest projects are purged periodically (`GUEST_PROJECT_PURGE_INTERVAL_MS`, runs on boot too).

### Client token storage

`shared/lib/guest-project-token.ts` keeps the plain token in `sessionStorage` under
`mappy:guestProjectToken:{projectId}` (read/write/clear helpers, wrapped in try/catch for
private-mode browsers). The editor page reads it to talk to the guest endpoints and forwards
it to `claim` once the visitor authenticates.
