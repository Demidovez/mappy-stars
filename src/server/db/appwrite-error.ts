import { AppwriteException } from "node-appwrite";

/**
 * True only for Appwrite "row/document not found" (HTTP 404) errors — the one case
 * a lookup should translate into `null`. Every other failure (network, auth, 5xx,
 * rate limit) must propagate so it surfaces as a 5xx + Sentry rather than being
 * silently swallowed and mistaken for "no such row" (a false 404/402 to the user).
 */
export function isAppwriteNotFound(error: unknown): boolean {
  return error instanceof AppwriteException && error.code === 404;
}
