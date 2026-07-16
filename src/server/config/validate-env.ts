import { getEnv } from "./env";
import { getPaymentProviderName, isFreemiusConfigured, isFreemiusSandbox } from "./freemius";

/** Each entry is an alias group — at least one of the names must be set. */
const REQUIRED_APPWRITE_ENV: readonly string[][] = [
  ["APPWRITE_ENDPOINT", "NEXT_PUBLIC_APPWRITE_ENDPOINT"],
  ["APPWRITE_PROJECT_ID", "NEXT_PUBLIC_APPWRITE_PROJECT_ID"],
  ["APPWRITE_API_KEY"],
  ["APPWRITE_DATABASE_ID"],
  ["APPWRITE_STORAGE_BUCKET"],
];

/**
 * Fail-fast validation of the environment the server cannot run without. Called from
 * `instrumentation.register()` so a misconfiguration crashes on boot with a clear message,
 * instead of surfacing as a lazy 500 on the first request that happens to need the var (M9).
 * Returns the list of missing keys (empty when the config is complete).
 */
export function collectMissingRequiredEnv(): string[] {
  const missing: string[] = [];

  for (const aliases of REQUIRED_APPWRITE_ENV) {
    if (!aliases.some((name) => getEnv(name)?.trim())) {
      missing.push(aliases.join(" | "));
    }
  }

  // Dedicated OAuth-state signing key is mandatory in production (see M7).
  if (process.env.NODE_ENV === "production" && !getEnv("OAUTH_STATE_SECRET")?.trim()) {
    missing.push("OAUTH_STATE_SECRET");
  }

  // Freemius secrets are only required when it's the active payment provider.
  if (getPaymentProviderName() === "freemius" && !isFreemiusConfigured()) {
    missing.push("FREEMIUS_* (PAYMENT_PROVIDER=freemius but the Freemius config is incomplete)");
  }

  // The `mock` provider fulfills every checkout for free (instant Plus + credits).
  // A production deploy that drops/misspells PAYMENT_PROVIDER silently falls back to
  // mock (getPaymentProviderName coerces any non-"freemius" value), turning the store
  // into a credit faucet with no error anywhere. Refuse to boot unless mock is opted
  // into explicitly. Sandbox Freemius is likewise a non-production mode.
  if (process.env.NODE_ENV === "production" && !getEnv("ALLOW_MOCK_PAYMENTS")?.trim()) {
    if (getPaymentProviderName() !== "freemius") {
      missing.push(
        "PAYMENT_PROVIDER=freemius (production refuses the free `mock` provider; set ALLOW_MOCK_PAYMENTS=true to override)",
      );
    } else if (isFreemiusSandbox()) {
      missing.push("FREEMIUS_SANDBOX must be off in production (set ALLOW_MOCK_PAYMENTS=true to override)");
    }
  }

  return missing;
}

export function assertRequiredServerEnv(): void {
  const missing = collectMissingRequiredEnv();

  if (missing.length > 0) {
    throw new Error(`Missing required environment configuration: ${missing.join(", ")}`);
  }
}
