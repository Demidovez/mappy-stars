import { afterEach, describe, expect, it, vi } from "vitest";

import { collectMissingRequiredEnv } from "@/server/config/validate-env";

function stubCompleteAppwriteEnv() {
  vi.stubEnv("APPWRITE_ENDPOINT", "https://appwrite.example.com/v1");
  vi.stubEnv("APPWRITE_PROJECT_ID", "proj");
  vi.stubEnv("APPWRITE_API_KEY", "key");
  vi.stubEnv("APPWRITE_DATABASE_ID", "mappy_stars_dev");
  vi.stubEnv("APPWRITE_STORAGE_BUCKET", "bucket");
  vi.stubEnv("PAYMENT_PROVIDER", "mock");
  vi.stubEnv("NODE_ENV", "test");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("collectMissingRequiredEnv", () => {
  it("reports nothing when the core Appwrite config is present (mock provider, non-prod)", () => {
    stubCompleteAppwriteEnv();

    expect(collectMissingRequiredEnv()).toEqual([]);
  });

  it("accepts the NEXT_PUBLIC_* aliases for endpoint/project", () => {
    stubCompleteAppwriteEnv();
    vi.stubEnv("APPWRITE_ENDPOINT", "");
    vi.stubEnv("APPWRITE_PROJECT_ID", "");
    vi.stubEnv("NEXT_PUBLIC_APPWRITE_ENDPOINT", "https://appwrite.example.com/v1");
    vi.stubEnv("NEXT_PUBLIC_APPWRITE_PROJECT_ID", "proj");

    expect(collectMissingRequiredEnv()).toEqual([]);
  });

  it("flags a missing Appwrite secret", () => {
    stubCompleteAppwriteEnv();
    vi.stubEnv("APPWRITE_API_KEY", "");

    expect(collectMissingRequiredEnv()).toContain("APPWRITE_API_KEY");
  });

  it("requires OAUTH_STATE_SECRET in production", () => {
    stubCompleteAppwriteEnv();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("OAUTH_STATE_SECRET", "");

    expect(collectMissingRequiredEnv()).toContain("OAUTH_STATE_SECRET");
  });

  it("flags incomplete Freemius config only when it is the active provider", () => {
    stubCompleteAppwriteEnv();
    vi.stubEnv("PAYMENT_PROVIDER", "freemius");
    // No FREEMIUS_* set.

    expect(collectMissingRequiredEnv().some((m) => m.startsWith("FREEMIUS_"))).toBe(true);
  });
});
