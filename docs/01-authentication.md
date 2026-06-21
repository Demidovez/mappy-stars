# Authentication & sessions

Authentication is **passwordless Email OTP** via **Appwrite Account** on the server only. The
browser never talks to Appwrite directly — it uses same-origin `/api/auth/*` routes.
Application-specific profile data lives in the `users` table inside the environment-specific
Appwrite database (`mappy_stars_dev` or `mappy_stars_prod`), where row `$id` matches the
Appwrite Account user `$id`.

Key files:

- `src/server/appwrite/client.ts` — server Appwrite clients (API key + JWT/session-scoped Account)
- `src/entities/user/auth/AuthProvider.tsx` — client session state
- `src/widgets/auth-modal/` — sign-in modal (`AuthModalProvider`, `openAuthModal()`)
- `src/server/http/{auth,auth-cookie}.ts` — JWT/session verification and httpOnly cookies
- `src/server/modules/auth/auth-service.ts` — OTP send/verify, refresh, logout
- Routes: `src/app/api/auth/{otp/send,otp/verify,logout,refresh,me}/route.ts`
- Email template: `docs/appwrite-otp-session-template.html` (paste into Appwrite Console)

## Sign-in UI

Authentication is a global modal (`AuthModalProvider` in `src/app/layout.tsx`).

Call sites use `openAuthModal({ onSuccess })` — header sign-in, Plus checkout, poster export, etc.
After successful OTP verification, `onSuccess` runs so the interrupted action can continue.

Two steps in the modal:

1. **Email** — optional display name + email → send OTP
2. **OTP** — 6-digit code from email → verify → signed in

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

## Session refresh & bootstrap

On page load the client calls `POST /api/auth/refresh` with `credentials: "include"`.
On `401`/`403` the client treats the user as signed out.

`POST /api/auth/logout` deletes the Appwrite session server-side and clears cookies.

## App profile

`GET /api/auth/me` ensures a matching row exists in the `users` table.

## Authenticating API routes

Protected API routes call `getAuthUser(req)` from `src/server/http/auth.ts`.

The client HTTP bridge attaches the current JWT to same-origin API requests and refreshes it
on a `401` via `POST /api/auth/refresh`.

## Appwrite Console setup (manual)

On `appwrite.shoomit.com` for project **mappy-stars**:

1. **Auth → Settings → Auth methods** — enable **Email OTP**; disable **Email/Password** after deploy.
2. **Auth → Platforms → Web** — add `https://mappy-stars.shoomit.com` and `http://localhost:4000`.
3. **Server `.env` (self-hosted Appwrite on VPS)** — set `_APP_SMTP_*` and `_APP_SYSTEM_EMAIL_ADDRESS`.
4. **Settings → SMTP** (project) — enable custom SMTP for branded auth templates.
5. **Auth → Templates → OTP session** — paste HTML from `docs/appwrite-otp-session-template.html`.
   Variables: `{{project}}`, `{{user}}`, `{{otp}}`.

## Existing password accounts

Users who registered with a password sign in the same way: enter email → receive OTP.
No password migration is required. Old password sessions expire naturally; users re-authenticate via OTP.
