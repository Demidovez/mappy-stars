# Authentication & sessions

Authentication is handled by **Appwrite Account** on the server only. The browser never talks
to Appwrite directly — it uses same-origin `/api/auth/*` routes. Application-specific profile
data lives in the `users` table inside the environment-specific Appwrite database
(`mappy_stars_dev` or `mappy_stars_prod`), where row `$id` matches the Appwrite Account user
`$id`.

Key files:

- `src/server/appwrite/client.ts` — server Appwrite clients (API key + JWT/session-scoped Account)
- `src/entities/user/auth/AuthProvider.tsx` — client session state
- `src/widgets/auth-modal/` — login/register modal (`AuthModalProvider`, `openAuthModal()`)
- `src/server/http/{auth,auth-cookie}.ts` — JWT/session verification and httpOnly cookies
- `src/server/modules/auth/auth-service.ts` — register/login/refresh and profile serialization
- Routes: `src/app/api/auth/{register,login,logout,refresh,me}/route.ts`

## Login / register UI

Authentication is presented as a global modal (`AuthModalProvider` in `src/app/layout.tsx`).
Call sites use `openAuthModal()` from `useAuthModal()` — for example the header sign-in button,
the projects list CTA, or gated actions such as Plus checkout and poster export. After a
successful login or register, an optional `onSuccess` callback runs so the interrupted action
can continue without a page navigation.

## Registration & login

The UI calls `POST /api/auth/register` or `POST /api/auth/login`. The server:

1. Creates or verifies the Appwrite Account user.
2. Creates a persistent Appwrite email/password session (SSR flow).
3. Mints a short-lived Appwrite JWT via `Users.createJWT`.
4. Returns `{ accessToken, user }` and sets two httpOnly cookies:
   - `ms_appwrite_session` — Appwrite session secret (long-lived)
   - `ms_session` — JWT used for `Authorization: Bearer` on API calls

`displayName` is stored on the Appwrite Account name field and mirrored in the `users` row.

Appwrite **Session Length** (Console → Auth → Security) must be at least **14 days** so users
stay signed in after closing the browser tab.

## Session refresh & bootstrap

On page load the client calls `POST /api/auth/refresh` with `credentials: "include"`. The
server reads the JWT from `ms_session` and/or the Appwrite session from `ms_appwrite_session`,
verifies credentials, extends the Appwrite session when needed, and returns a fresh JWT plus
the app profile. On `401` the client treats the user as signed out.

`POST /api/auth/logout` deletes the Appwrite session server-side and clears both cookies.

## App profile

`GET /api/auth/me` verifies the JWT (cookie or Bearer) and ensures a matching row exists in
the `users` table. Dev and prod databases keep separate app profiles while Appwrite Account
users remain shared across environments.

## Authenticating API routes

Protected API routes call `getAuthUser(req)` from `src/server/http/auth.ts`:

- Reads `Authorization: Bearer <jwt>` or the `ms_session` cookie.
- Verifies it with a JWT-scoped `Account.get()` call.
- Returns `{ userId, email, displayName? }`, where `userId` is the Appwrite Account `$id`.

The client HTTP bridge attaches the current JWT to same-origin API requests and refreshes it
on a `401` via `POST /api/auth/refresh`.
