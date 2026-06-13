# HTTP infrastructure & API client

Shared request-boundary plumbing reused by every API route, plus the client-side fetch
wrapper. The server helpers deliberately reproduce the old NestJS behavior (error shape,
validation pipe, throttler) so the migration to Next.js routes was 1:1.

Key files:

- Server: `src/server/http/{errors,validate,rate-limit,uuid,auth}.ts`, `src/server/config/env.ts`
- Client: `src/shared/api/{client,utils,types,auth-bridge}.ts`

## Error handling (`http/errors.ts`)

An `AppError` hierarchy (status 500 base) with subclasses: `BadRequestError` (400),
`UnauthorizedError` (401), `ForbiddenError` (403), `NotFoundError` (404), `ConflictError`
(409), `TooManyRequestsError` (429), `BadGatewayError` (502), `ServiceUnavailableError`
(503).

`withErrorHandling(handler)` wraps each route. Thrown `AppError`s serialize to a consistent
JSON body; anything else is logged and returned as a generic `500`:

```jsonc
{ "statusCode": 400, "message": "email: Invalid email", "error": "Bad Request" }
```

`message` may be a string or string[] (validation collects all issues).

## Validation (`http/validate.ts`)

- `parseJson(req, schema)` — parses the JSON body (empty body → `{}`), validates with zod,
  throws `BadRequestError` with **flattened** `"field.path: message"` strings on failure.
- `parseQuery(req, schema)` — same for URL search params.

Schemas use `.strict()` to reject unknown keys (the old `forbidNonWhitelisted`).
`parseUuidParam(value)` (`http/uuid.ts`) validates UUID route params.

## Rate limiting (`http/rate-limit.ts`)

In-memory **fixed-window** limiter keyed by `${bucket}:${clientIp}` (a `Map`, reset on
restart — fine for a single container). `rateLimit(req, { bucket, limit, windowMs })` throws
`429` when exceeded. Client IP is resolved from `X-Forwarded-For` → `X-Real-IP` →
`CF-Connecting-IP` → `"unknown"`.

Limits in use: contact `5/60s`, image upload `30/60s`, export `5/10min` (the export one is
DB-counted, not in-memory).

## Env config (`config/env.ts`)

- `requireEnv(name)` — throws if missing/empty (used for `DATABASE_URL` and Supabase server settings).
- `getEnv(name)` / `getEnvNumber(name, fallback)` / `getEnvBool(name)` — soft accessors.

## The API client (`shared/api`)

Base URL from `NEXT_PUBLIC_API_URL` (empty → same-origin `/api`). Three request flavors, all
`credentials: "include"`:

- `publicJsonRequest` — no auth (login, register, health, contact, guest project create).
- `guestJsonRequest` — adds `X-Guest-Token`.
- `authorizedJsonRequest` — goes through `authorizedFetch` (Bearer token + single-flight 401
  refresh; see `01-authentication.md`).

Non-2xx responses throw **`ApiRequestError`** (`{ status, body }`). `toErrorMessage(body,
fallback)` extracts a user-facing string from `message`/`error`/fallback.

`shared/api/types.ts` holds the shared DTOs (`EditorProject`, `ProjectSummary`, `ApiUser`,
`AuthResponse`, `ExportJob`, `ChangelogResponse`, the element configs, etc.) used by both the
client and the typed responses.
