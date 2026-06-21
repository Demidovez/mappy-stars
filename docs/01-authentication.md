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
- `src/widgets/email-verification/` — post-register verification UI (resend + instructions)
- `src/server/http/{auth,auth-cookie}.ts` — JWT/session verification and httpOnly cookies
- `src/server/modules/auth/auth-service.ts` — register/login/refresh, verification helpers
- Routes: `src/app/api/auth/{register,login,logout,refresh,me,verify-email}/route.ts`
- Page: `src/app/verify-email/page.tsx` — handles confirmation links from email

## Login / register UI

Authentication is presented as a global modal (`AuthModalProvider` in `src/app/layout.tsx`).
Call sites use `openAuthModal()` from `useAuthModal()` — for example the header sign-in button,
the projects list CTA, or gated actions such as Plus checkout and poster export. After a
successful **login**, an optional `onSuccess` callback runs so the interrupted action can continue.

After **registration**, the modal shows a “check your email” step. The user is **not signed in**
until they confirm via the link in the email.

## Registration & login

### Register (`POST /api/auth/register`)

1. Creates an Appwrite Account user (or reuses an existing **unverified** account with the same email).
2. Sends a verification email via a **temporary** Appwrite session (then deletes that session).
3. Does **not** create a row in the `users` table.
4. Does **not** set auth cookies.
5. Returns `{ pendingVerification: true, email, verificationEmailSent }`.

### Login (`POST /api/auth/login`)

1. Verifies email/password with Appwrite.
2. If email is **not** verified: sends another verification email, deletes the session, returns `403 AUTH_EMAIL_NOT_VERIFIED`.
3. If verified: creates/ensures the `users` row, mints JWT, sets cookies, returns `{ accessToken, user }`.

`displayName` is stored on the Appwrite Account name field and mirrored in the `users` row after verification.

Appwrite **Session Length** (Console → Auth → Security) must be at least **14 days** so users
stay signed in after closing the browser tab.

## Email verification

Flow:

1. After register, Appwrite sends a verification email with a confirmation link (`{{redirect}}`).
2. User clicks the link → `/verify-email?userId=…&secret=…` → `POST /api/auth/verify-email`.
3. Server confirms with Appwrite, creates the `users` row, opens a server session, sets auth cookies.
4. **Resend**: `POST /api/auth/verify-email/resend` with `{ email, password }` (rate-limited).

Redirect URL for Appwrite is `${SITE_URL}/verify-email` (see `src/server/modules/auth/verification-url.ts`).

### Appwrite Console setup (manual)

On `appwrite.shoomit.com` for project **mappy-stars**:

1. **Auth → Platforms → Web** — add `https://mappy-stars.shoomit.com` and `http://localhost:4000`.
2. **Server `.env` (self-hosted Appwrite on VPS)** — set `_APP_SMTP_*` and `_APP_SYSTEM_EMAIL_ADDRESS`. Without this, auth emails fail with **SMTP Disabled**.
3. **Settings → SMTP** (project) — enable custom SMTP for branded auth templates.
4. **Auth → Templates → Email verification** — button linking to `{{redirect}}`. Only `{{user}}`, `{{project}}`, and `{{redirect}}` are supported (not `{{otp}}`).
5. Do **not** enable hard login blocking in Appwrite Console; the app enforces verification itself.

Local dev: set `SITE_URL=http://localhost:4000` in `.env.local`.

## Session refresh & bootstrap

On page load the client calls `POST /api/auth/refresh` with `credentials: "include"`. Unverified
sessions are rejected with `403`. On `401`/`403` the client treats the user as signed out.

`POST /api/auth/logout` deletes the Appwrite session server-side and clears both cookies.

## App profile

`GET /api/auth/me` requires a verified email. It ensures a matching row exists in the `users` table.

## Authenticating API routes

Protected API routes call `getAuthUser(req)` from `src/server/http/auth.ts`. Unverified users
cannot obtain a valid JWT through the app API.

The client HTTP bridge attaches the current JWT to same-origin API requests and refreshes it
on a `401` via `POST /api/auth/refresh`.
