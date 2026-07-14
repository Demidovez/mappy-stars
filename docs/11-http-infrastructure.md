# HTTP infrastructure & API client

Shared request-boundary plumbing reused by every API route, plus the client-side fetch
wrapper. The server helpers deliberately reproduce the old NestJS behavior (error shape,
validation pipe, throttler) so the migration to Next.js routes was 1:1.

Key files:

- Server: `src/server/http/{errors,validate,rate-limit,uuid,auth,auth-cookie}.ts`, `src/server/config/env.ts`
- Security headers: `src/shared/lib/security-headers.ts` (applied globally via `next.config.ts` `headers()`)
- Client: `src/shared/api/{client,utils,types,auth-bridge,http-error}.ts`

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

`message` may be a string or string[] (validation collects all issues). Machine-readable codes also appear in `shared/lib/error-codes.ts` for client-side branching.

## Validation (`http/validate.ts`)

- `parseJson(req, schema)` — parses the JSON body (empty body → `{}`), validates with zod,
  throws `BadRequestError` with **flattened** `"field.path: message"` strings on failure.
- `parseQuery(req, schema)` — same for URL search params.

Schemas use `.strict()` to reject unknown keys (the old `forbidNonWhitelisted`).
`parseUuidParam(value)` / `parseAppwriteIdParam(value)` (`http/uuid.ts`) validate route params.

## Rate limiting (`http/rate-limit.ts`)

In-memory **fixed-window** limiter keyed by `${bucket}:${clientIp}` (a `Map`, reset on
restart — fine for a single container). `rateLimit(req, { bucket, limit, windowMs })` throws
`429` when exceeded.

**Client IP** (`clientIp`): reads `X-Forwarded-For` and takes the **Nth-from-last** hop, where
`N = TRUSTED_PROXY_COUNT` (default `1`). Never use the leftmost entry — it is client-spoofable.
Falls back to `X-Real-IP`, `CF-Connecting-IP`, then `"unknown"`.

Limits in use: OTP send `5/60s`, OTP verify `10/60s`, OAuth start `10/60s`, contact `5/60s`,
image upload `30/60s`, export `5/10min` (the export one is DB-counted, not in-memory).

> State is per-process — not shared across replicas. Move to Redis before horizontal scaling.

## Security headers (`shared/lib/security-headers.ts`)

`buildSecurityHeaders()` returns CSP + hardening headers for every route: `default-src 'self'`,
`frame-ancestors 'none'`, allow-listed `connect-src`/`script-src` for Umami and Freemius,
`img-src` for Google avatars. Dev mode adds `'unsafe-eval'` and localhost websockets for HMR.

Sentry events are tunneled through `/monitoring` (configured in `next.config.ts`).

## Env config (`config/env.ts`)

- `requireEnv(name)` — throws if missing/empty (used for Appwrite server settings).
- `getEnv(name)` / `getEnvNumber(name, fallback)` / `getEnvBool(name)` — soft accessors.

## The API client (`shared/api`)

Base URL from `NEXT_PUBLIC_API_URL` (empty → same-origin `/api`). Three request flavors, all
`credentials: "include"`:

- `publicJsonRequest` — no auth (OTP send/verify, refresh, logout, guest project create, contact, `GET /billing/pricing`, `GET /project-templates`, template thumb streams).
- `guestJsonRequest` — adds `X-Guest-Token`.
- `authorizedJsonRequest` — goes through `authorizedFetch` (Bearer token + single-flight 401
  refresh; see `01-authentication.md`).

Non-2xx responses throw **`ApiRequestError`** (`{ status, body, code? }`). `toErrorMessage(body,
fallback)` extracts a user-facing string from `message`/`error`/fallback.

`shared/api/types.ts` holds the shared DTOs (`EditorProject`, `ProjectSummary`, `ProjectTemplateSummary`, `AdminProjectTemplate`, `ApiUser`,
`AuthResponse`, `ExportJob`, `CreditsPricing`, the element configs, etc.) used by both the
client and the typed responses.

Template helpers: `listProjectTemplates`, `createProjectFromTemplate` (authorized),
`listAdminProjectTemplates` / `createAdminProjectTemplate` / `updateAdminProjectTemplate` /
`deleteAdminProjectTemplate` (admin only — see `17-project-templates.md`).

## Marketing cache (`src/proxy.ts`)

Next.js 16 **proxy** (not middleware) sets `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` on marketing routes: `/`, `/privacy`, `/terms`, `/llms.txt`, `/sitemap.xml`, `/robots.txt`.
