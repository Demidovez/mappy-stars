# Authentication & sessions

Authentication is handled by **Supabase Auth**. The app no longer stores password hashes or
refresh tokens in its own tables. Application-specific profile data lives in
`${DB_SCHEMA}.users`, where `id` is the same UUID as `auth.users.id`.

Key files:

- `src/shared/supabase/client.ts` — browser Supabase client
- `src/server/supabase/client.ts` — server Supabase clients
- `src/entities/user/auth/AuthProvider.tsx` — client session state
- `src/server/http/auth.ts` — API route authentication helper
- `src/server/modules/auth/auth-service.ts` — app profile serialization/compat API handlers
- Routes: `src/app/api/auth/{register,login,logout,refresh,me}/route.ts`

## Registration & login

The main UI uses `supabase.auth.signUp`, `signInWithPassword`, `signOut`, and Supabase's
built-in browser session persistence/refresh. `displayName` is passed as
`user_metadata.display_name`.

For compatibility, `/api/auth/register` and `/api/auth/login` still exist and return:

```jsonc
{
  "accessToken": "<supabase access token>",
  "user": { "id", "email", "displayName", "subscriptionTier", "credits", "promoCodeActivatedAt", "createdAt" }
}
```

`POST /api/auth/refresh` is deprecated and returns `410`; refresh is handled by Supabase
Auth.

## App profile

`GET /api/auth/me` verifies the Supabase access token and ensures a matching row exists in
`${DB_SCHEMA}.users`. This lets dev and prod schemas keep separate app profiles while the
underlying `auth.users` table remains shared by the Supabase instance.

## Authenticating API routes

Protected API routes call `getAuthUser(req)` from `src/server/http/auth.ts`:

- Reads `Authorization: Bearer <supabase access token>`.
- Verifies it with `supabase.auth.getUser(token)`.
- Returns `{ userId, email, displayName? }`, where `userId` is `auth.users.id`.

The client HTTP bridge attaches the current Supabase access token to same-origin API
requests and asks Supabase to refresh the session on a `401`.
