# Authentication & sessions

Authentication is handled by **Appwrite Account** on the server only. The browser never talks
to Appwrite directly — it uses same-origin `/api/auth/*` routes. Application-specific profile
data lives in the `users` table inside the environment-specific Appwrite database
(`mappy_stars_dev` or `mappy_stars_prod`), where row `$id` matches the Appwrite Account user
`$id`.

Key files:

- `src/server/appwrite/client.ts` — server Appwrite clients (API key + JWT-scoped Account)
- `src/entities/user/auth/AuthProvider.tsx` — client session state
- `src/server/http/{auth,auth-cookie}.ts` — JWT verification and httpOnly session cookie
- `src/server/modules/auth/auth-service.ts` — register/login/refresh and profile serialization
- Routes: `src/app/api/auth/{register,login,logout,refresh,me}/route.ts`

## Registration & login

The UI calls `POST /api/auth/register` or `POST /api/auth/login`. The server:

1. Creates or verifies the Appwrite Account user.
2. Mints an Appwrite JWT via `Users.createJWT`.
3. Returns `{ accessToken, user }` and sets an httpOnly `ms_session` cookie.

`displayName` is stored on the Appwrite Account name field and mirrored in the `users` row.

## Session refresh & bootstrap

On page load the client calls `POST /api/auth/refresh` with `credentials: "include"`. The
server reads the JWT from the `ms_session` cookie (or `Authorization` header), verifies it, and
returns a fresh JWT plus the app profile. On `401` the client treats the user as signed out.

`POST /api/auth/logout` clears the `ms_session` cookie.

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
