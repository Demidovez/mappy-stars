import { requireEnv } from "@/server/config/env";

const encoder = new TextEncoder();

/**
 * Access secret keeps the legacy fallback the passport strategy used on the
 * verify side, so sign and verify always agree even if the env is unset in dev.
 */
export function accessSecret(): Uint8Array {
  return encoder.encode(
    process.env.JWT_ACCESS_SECRET ?? "change-me-access-secret",
  );
}

export function refreshSecret(): Uint8Array {
  return encoder.encode(requireEnv("JWT_REFRESH_SECRET"));
}
