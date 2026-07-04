# Authentication & sessions

Authentication supports **passwordless Email OTP** and **Google OAuth** via **Appwrite Account** on the server only. The
browser never talks to Appwrite directly — it uses same-origin `/api/auth/*` routes.
Application-specific profile data lives in the `users` table inside the environment-specific
Appwrite database (`mappy_stars_dev` or `mappy_stars_prod`), where row `$id` matches the
Appwrite Account user `$id`.

Key files:

- `src/server/appwrite/client.ts` — server Appwrite clients (API key + JWT/session-scoped Account)
- `src/entities/user/auth/AuthProvider.tsx` — client session state
- `src/widgets/auth-modal/` — sign-in modal (`AuthModalProvider`, `openAuthModal()`)
- `src/server/http/{auth,auth-cookie}.ts` — JWT/session verification and httpOnly cookies
- `src/server/modules/auth/auth-service.ts` — OTP send/verify, Google OAuth, refresh, logout
- `src/server/modules/auth/{google-profile,oauth-state,oauth-redirect}.ts` — Google avatar + OAuth state
- Routes: `src/app/api/auth/{otp/send,otp/verify,oauth/google,oauth/callback,logout,refresh,me,profile}/route.ts`
- Email template: `docs/appwrite-otp-session-template.html` (paste into Appwrite Console)

## Sign-in UI

Authentication is a global modal (`AuthModalProvider` in `src/app/layout.tsx`).

Call sites use `openAuthModal({ onSuccess })` — header sign-in, Plus checkout, poster export, etc.
After successful OTP verification, `onSuccess` runs so the interrupted action can continue.

Steps in the modal:

1. **Email** — optional display name + email → send OTP, or **Continue with Google**
2. **OTP** — 6-digit code from email → verify → signed in
3. **Profile name** — only when login succeeds but the `users` row has no display name yet

## Email OTP flow

### Send code (`POST /api/auth/otp/send`)

Body: `{ email, displayName? }`

1. Resolves existing Appwrite user by email or generates a new `userId`.
2. Calls `Account.createEmailToken({ userId, email })` (Appwrite sends OTP email).
3. Returns `{ userId, email, otpSent: true }` — no auth cookies.

Rate limit: 5 requests/minute per IP.

### Verify code (`POST /api/auth/otp/verify`)

Body: `{ userId, otp, displayName? }`

1. Calls `Account.createSession({ userId, secret: otp })`.
2. Optionally updates Appwrite Account name from `displayName`.
3. Ensures the `users` row (signup credits on first login).
4. Mints JWT, sets httpOnly session cookies, returns `{ accessToken, user }`.

Rate limit: 10 requests/minute per IP.

OTP login proves email ownership — no separate verification step.

Appwrite **Session Length** (Console → Auth → Security) must be at least **14 days** so users
stay signed in after closing the browser tab.

## Google OAuth flow

### Start (`GET /api/auth/oauth/google`)

Query: `intent=login|register`, optional `firstName`, `lastName`, `returnTo`

1. Stores signed OAuth state in httpOnly cookie `ms_oauth_state` (intent, return path, optional display name).
2. Calls `Account.createOAuth2Token({ provider: Google, success, failure })`.
3. Redirects the browser to Google.

Rate limit: 10 requests/minute per IP.

### Callback (`GET /api/auth/oauth/callback`)

Query from Appwrite: `userId`, `secret` (or `error`)

1. Reads and clears OAuth state cookie.
2. Calls `Account.createSession({ userId, secret })`.
3. Fetches Google profile picture via `providerAccessToken` → `users.avatarUrl`.
4. Ensures the `users` row, mints JWT, sets httpOnly session cookies.
5. Redirects back to `returnTo` (or `/`) with optional `authOutcome` query for follow-up UI steps.

Google avatar policy:

- Empty `avatarUrl` → store Google `picture`
- Existing Google URL (`*.googleusercontent.com`) → refresh on each Google sign-in
- Custom/non-Google URL → never overwrite

## Session refresh & bootstrap

On page load the client calls `POST /api/auth/refresh` with `credentials: "include"`.
On `401`/`403` the client treats the user as signed out.

`POST /api/auth/logout` deletes the Appwrite session server-side and clears cookies.

## App profile

`GET /api/auth/me` ensures a matching row exists in the `users` table.

`PATCH /api/auth/profile` — body `{ displayName }` (validated by `profileNameSchema`). Updates the Appwrite Account name and the `users.displayName` row. Used by the post-OTP "profile name" step in the auth modal.

## Authenticating API routes

Protected API routes call `getAuthUser(req)` from `src/server/http/auth.ts`.

The client HTTP bridge attaches the current JWT to same-origin API requests and refreshes it
on a `401` via `POST /api/auth/refresh`.

## Appwrite Console setup (manual)

On `appwrite.shoomit.com` for project **mappy-stars**:

1. **Auth → Settings → Auth methods** — enable **Email OTP**; disable **Email/Password** after deploy.
2. **Auth → Settings → OAuth2 Providers → Google** — enable, paste Google Cloud Client ID and Client Secret.
3. Copy the **Redirect URI** from the Google provider modal into Google Cloud Console → OAuth client → Authorized redirect URIs.
4. **Auth → Platforms → Web** — add `https://mappy-stars.shoomit.com` and `http://localhost:4000`.
5. **Auth → Security → Session Length** — at least **14 days**.
6. Ensure server API key (`APPWRITE_API_KEY`) has `sessions.write`.
7. **Server `.env` (self-hosted Appwrite on VPS)** — set `_APP_SMTP_*` and `_APP_SYSTEM_EMAIL_ADDRESS`.
8. **Settings → SMTP** (project) — enable custom SMTP for branded auth templates.
9. **Auth → Templates → OTP session** — paste HTML from `docs/appwrite-otp-session-template.html`.
   Variables: `{{project}}`, `{{user}}`, `{{otp}}`.

### Google Cloud Console (manual)

1. **OAuth consent screen** — External, scopes: `openid`, `email`, `profile`.
2. **Credentials → OAuth client ID → Web application**:
   - Authorized JavaScript origins: `https://mappy-stars.shoomit.com`, `http://localhost:4000`
   - Authorized redirect URIs: value from Appwrite Console (step 3 above)

## Existing password accounts

Users who registered with a password sign in the same way: enter email → receive OTP.
No password migration is required. Old password sessions expire naturally; users re-authenticate via OTP.
