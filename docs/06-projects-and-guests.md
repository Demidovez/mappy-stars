# Projects & the guest flow

Projects are the top-level documents. A signed-in user owns their projects; an anonymous
visitor can create and edit a **guest project** identified by a secret token, then **claim**
it into their account after signing up.

Key files:

- `src/server/modules/projects/{projects-service,schemas}.ts`
- Owned routes: `src/app/api/projects/route.ts`, `src/app/api/projects/[projectId]/route.ts`
- Guest routes: `src/app/api/projects/guest/route.ts`,
  `…/guest/[projectId]/editor-state/route.ts`, `…/guest/[projectId]/claim/route.ts`
- Client token storage: `src/shared/lib/guest-project-token.ts`

## Owned project CRUD

| Method / route              | Service                 | Notes                                                                                       |
| --------------------------- | ----------------------- | ------------------------------------------------------------------------------------------- |
| `POST /api/projects`        | `createForUser`         | Body `{ name? }` (max 120). Seeds default canvas (3508×4961, `#0f172a`) + starter elements. |
| `GET /api/projects`         | `listForUser`           | Array of `ProjectSummary` (incl. `elementCount`), newest first.                             |
| `GET /api/projects/[id]`    | `getProjectSummary`     | Ownership-checked (`404` otherwise).                                                        |
| `PATCH /api/projects/[id]`  | `updateProjectMetadata` | Name/poster fields; normalized; can replace the element set.                                |
| `DELETE /api/projects/[id]` | `removeProject`         | Cascades to elements. Returns `{ success: true }`.                                          |

The full poster document (with elements) is read/written through the editor-state endpoints
documented in `03-editor-state.md`.

## Guest projects

A guest project is a row with **`owner_id = NULL`** plus a hashed token.

**Creation** — `POST /api/projects/guest` (no auth). `createGuestProject` generates a plain
token `randomBytes(32).toString("base64url")`, stores **only its SHA-256 hex** in
`guest_token_hash`, sets `guest_token_expires_at = now + 30 days`
(`GUEST_PROJECT_TOKEN_TTL_DAYS`), and returns the editor state **plus the plain
`guestToken`** (shown once).

**Access** — guest editor-state requests pass the token in the `X-Guest-Token` header.
`assertGuestProject(projectId, token)` validates that the project is unclaimed
(`owner_id IS NULL`), not expired, and that a **timing-safe** hash comparison matches.
Invalid/expired → `403`; missing → `404`.

- `GET /api/projects/guest/[id]/editor-state` → `getGuestEditorState`.
- `PUT /api/projects/guest/[id]/editor-state` → `updateGuestEditorState` (same normalization
  and atomic element replacement as the owned path). Honors the
  `FORCE_EDITOR_SAVE_FAILURE=true` test hook (returns `503`).

**Claim** — `POST /api/projects/guest/[id]/claim` (authenticated), body `{ guestToken }`
(min 32 chars). `claimGuestProject` re-validates the token, then sets `owner_id = userId`
and clears `guest_token_hash` / `guest_token_expires_at`. After claiming, the guest token no
longer grants access (the project is now owned).

### Client token storage

`shared/lib/guest-project-token.ts` keeps the plain token in `sessionStorage` under
`mappy:guestProjectToken:{projectId}` (read/write/clear helpers, wrapped in try/catch for
private-mode browsers). The editor page reads it to talk to the guest endpoints and forwards
it to `claim` once the visitor authenticates.
