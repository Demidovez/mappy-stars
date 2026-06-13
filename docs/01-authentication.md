# Authentication & sessions

Authentication is handled by **Appwrite Account**. The app no longer stores password hashes or
refresh tokens in its own tables. Application-specific profile data lives in the `users`
table inside the environment-specific Appwrite database (`mappy_stars_dev` or
`mappy_stars_prod`), where row `$id` matches the Appwrite Account user `$id`.

Key files:

- `src/shared/appwrite/client.ts` — browser Appwrite client (`Account`)
- `src/server/appwrite/client.ts` — server Appwrite clients (API key + JWT-scoped Account)
- `src/entities/user/auth/AuthProvider.tsx` — client session state
- `src/server/http/auth.ts` — API route authentication helper
- `src/server/modules/auth/auth-service.ts` — register/login and profile serialization
- Routes: `src/app/api/auth/{register,login,logout,refresh,me}/route.ts`

## Registration & login

The main UI creates an Appwrite email/password session in the browser, then requests a JWT
via `account.createJWT()` and calls `GET /api/auth/me` to load the app profile.
`displayName` is stored on the Appwrite Account name field and mirrored in the `users` row.

For compatibility, `/api/auth/register` and `/api/auth/login` still exist and return:

```jsonc
{
  "accessToken": "<appwrite jwt>",
  "user": { "id", "email", "displayName", "subscriptionTier", "credits", "promoCodeActivatedAt", "createdAt" }
}
```

`POST /api/auth/refresh` is deprecated and returns `410`; the client obtains a fresh JWT
from Appwrite when needed.

## App profile

`GET /api/auth/me` verifies the Bearer JWT and ensures a matching row exists in the `users`
table. Dev and prod databases keep separate app profiles while Appwrite Account users remain
shared across environments (same pattern as the old shared `auth.users` table).

## Authenticating API routes

Protected API routes call `getAuthUser(req)` from `src/server/http/auth.ts`:

- Reads `Authorization: Bearer <appwrite jwt>`.
- Verifies it with a JWT-scoped `Account.get()` call.
- Returns `{ userId, email, displayName? }`, where `userId` is the Appwrite Account `$id`.

The client HTTP bridge attaches the current JWT to same-origin API requests and refreshes it
on a `401` via `account.createJWT()`.
