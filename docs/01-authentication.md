# Authentication & sessions

JWT-based auth with short-lived access tokens and rotating, DB-backed refresh tokens kept
in an httpOnly cookie. Passwords are hashed with `bcryptjs`. Tokens are signed/verified
with `jose`.

Key files:
- `src/server/modules/auth/auth-service.ts`, `src/server/modules/auth/schemas.ts`
- `src/server/auth/tokens.ts` (signing/verification), `src/server/auth/cookies.ts`
- `src/server/http/auth.ts` (`getAuthUser`)
- Routes: `src/app/api/auth/{register,login,logout,refresh,me}/route.ts`
- Client: `src/entities/user/auth/auth-context.tsx`, `src/shared/api/auth-bridge.ts`

## Registration & login

- **`POST /api/auth/register`** — body `{ email, password (min 8), displayName? }` (strict
  zod). Rejects duplicate email with `409 Conflict`. Password hashed with
  `bcrypt.hash(password, 10)`. Sends a (stubbed) welcome email, then returns an auth
  response.
- **`POST /api/auth/login`** — body `{ email, password }`. Looks the user up
  case-insensitively, compares with `bcrypt.compare`. Invalid credentials →
  `401 Unauthorized` with a generic message (no user-enumeration).

Both return:

```jsonc
{
  "accessToken": "<jwt>",
  "user": { "id", "email", "displayName", "subscriptionTier", "promoCodeActivatedAt", "createdAt" }
}
```

The refresh token is **never** in the JSON body — it's set as an httpOnly cookie.

## Access token

Signed in `tokens.ts` via `signAccessToken`:
- Algorithm **HS256**, secret from `JWT_ACCESS_SECRET` (dev fallback `change-me-access-secret`).
- Claims: `sub` (user id), `email`, plus `iat`/`exp`.
- **Expiry: 15 minutes.**

Verified by `verifyAccessToken`. It is stateless — there is no server-side access-token
revocation; logout works by killing the refresh token instead.

## Refresh token (rotation)

Signed via `signRefreshToken`: HS256 with `JWT_REFRESH_SECRET` (**required** — the app
throws on startup use if missing), claims `sub`, `email`, `jti` (a random UUID), **expiry
30 days**.

Each issued refresh token's `jti` is persisted in the **`refresh_tokens`** table
(`id = jti`, `user_id`, `expires_at`). The TTL constant is
`REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000`.

**`POST /api/auth/refresh`** implements one-time-use rotation:
1. Verify the incoming refresh token.
2. `DELETE` its `jti` row (scoped to `user_id`). If 0 rows deleted → token already used or
   invalid → `401`.
3. Load the user, then issue a brand-new access **and** refresh token (new `jti` row).

This means a refresh token can be used exactly once; reuse is rejected.

The refresh endpoint reads the token from the httpOnly cookie first, falling back to a
`{ refreshToken }` body field for legacy clients (`readRefreshTokenFromRequest`).

### Refresh cookie (`cookies.ts`)

| Property | Value |
| --- | --- |
| Name | `mappy_refresh` (override: `REFRESH_COOKIE_NAME`) |
| Path | `/api/auth` (so it's only sent to auth routes) |
| httpOnly | `true` |
| secure | `true` in production; override with `REFRESH_COOKIE_SECURE`; forced `true` when SameSite=none |
| sameSite | `lax` (override: `REFRESH_COOKIE_SAME_SITE`) |
| maxAge | 30 days (`REFRESH_TTL_SECONDS`) |

`clearRefreshTokenCookie` sets `maxAge: 0` to delete it.

## Authenticating API routes

`src/server/http/auth.ts` exports `getAuthUser(req)`:
- Reads `Authorization: Bearer <token>`, verifies it, returns `{ userId, email }`.
- Throws `UnauthorizedError` (401) on missing/invalid token or missing `sub`.

Protected routes call it at the top, e.g. `GET /api/auth/me` returns the profile for
`getAuthUser(req).userId`.

## Client-side session

`auth-context.tsx` (`AuthProvider` / `useAuth`) holds `{ accessToken, user }` in React
state and mirrors it to `localStorage` under `mappy-stars-session` (access token + user
only — the refresh token lives solely in the cookie).

The HTTP plumbing lives in `auth-bridge.ts`, which the context registers handlers into:
- **`authorizedFetch`** attaches `Authorization: Bearer <accessToken>` and
  `credentials: "include"`. On a `401`, it triggers a refresh and retries once.
- **`refreshSessionSingleFlight`** de-duplicates concurrent refreshes (one in-flight promise
  shared by all callers). On a `401` during refresh it clears the session.

The provider also **proactively refreshes**:
- A timer fires ~2 minutes before the access token's `exp` (decoded client-side, never
  trusted for authz).
- On `visibilitychange` to visible, if the token expires within 60s, it refreshes.

On boot it tries `refresh` (via cookie), falling back to a legacy localStorage refresh
token if present, then clears the session on a hard `401`.

## Logout

- Client `logout()` calls `POST /api/auth/logout` (errors ignored) and always clears local
  state/localStorage.
- The server route clears the refresh cookie and returns `{ success: true }`. Access tokens
  are not invalidated server-side; they simply expire within 15 minutes and can't be
  renewed once the refresh cookie is gone.
