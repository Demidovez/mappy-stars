import { TooManyRequestsError } from "./errors";

/**
 * In-memory fixed-window rate limiter — replaces @nestjs/throttler. Suitable
 * for the single-container deployment. Keyed by bucket + client IP.
 *
 * Global default in Nest was 120 req / 60s; per-route overrides: contact
 * 5/60s, user-images upload 30/60s. The export 5/10min limit stays DB-driven
 * in the export service.
 */
type Window = { count: number; resetAt: number };

const store = new Map<string, Window>();

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");

  if (fwd) return fwd.split(",")[0]!.trim();

  return (
    req.headers.get("x-real-ip") ??
    req.headers.get("cf-connecting-ip") ??
    "unknown"
  );
}

export function rateLimit(
  req: Request,
  opts: { bucket: string; limit: number; windowMs: number },
): void {
  const key = `${opts.bucket}:${clientIp(req)}`;
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + opts.windowMs });

    return;
  }

  if (existing.count >= opts.limit) {
    throw new TooManyRequestsError();
  }

  existing.count += 1;
}
