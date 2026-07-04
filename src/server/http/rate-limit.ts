import { getEnvNumber } from "@/server/config/env";

import { TooManyRequestsError } from "./errors";

/**
 * In-memory fixed-window rate limiter — replaces @nestjs/throttler. Suitable
 * for the single-container deployment. Keyed by bucket + client IP.
 *
 * Global default in Nest was 120 req / 60s; per-route overrides: contact
 * 5/60s, user-images upload 30/60s. The export 5/10min limit stays DB-driven
 * in the export service.
 *
 * NOTE: state is per-process — it resets on redeploy and is not shared across
 * replicas. Move to a shared store (Redis) before running more than one instance.
 */
type Window = { count: number; resetAt: number };

const store = new Map<string, Window>();
/** Beyond this many tracked keys, evict expired windows before inserting a new one. */
const MAX_TRACKED_KEYS = 10_000;

/**
 * Real client IP as seen by the outermost trusted reverse proxy.
 *
 * nginx/Traefik APPEND the connecting peer to `X-Forwarded-For`, so the
 * trustworthy entry is at the END of the list — every entry to the left is
 * client-supplied and forgeable. We take the Nth-from-last hop, where N =
 * `TRUSTED_PROXY_COUNT` (default 1 = the single proxy in front). Never key rate
 * limits off the leftmost value, or a client can rotate a fake IP per request
 * and bypass every limit (e.g. brute-force OTP).
 */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");

  if (fwd) {
    const parts = fwd
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

    const trustedProxies = Math.max(1, Math.floor(getEnvNumber("TRUSTED_PROXY_COUNT", 1)));

    return parts[parts.length - trustedProxies] ?? parts.at(-1) ?? "unknown";
  }

  return req.headers.get("x-real-ip") ?? req.headers.get("cf-connecting-ip") ?? "unknown";
}

function sweepExpired(now: number): void {
  for (const [key, window] of store) {
    if (window.resetAt <= now) {
      store.delete(key);
    }
  }
}

export function rateLimit(req: Request, opts: { bucket: string; limit: number; windowMs: number }): void {
  const key = `${opts.bucket}:${clientIp(req)}`;
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    // Bound memory: drop windows that have already elapsed before tracking a new key.
    if (store.size > MAX_TRACKED_KEYS) {
      sweepExpired(now);
    }

    store.set(key, { count: 1, resetAt: now + opts.windowMs });

    return;
  }

  if (existing.count >= opts.limit) {
    throw new TooManyRequestsError();
  }

  existing.count += 1;
}
