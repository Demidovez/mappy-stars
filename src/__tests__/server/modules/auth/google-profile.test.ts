import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchGoogleProfilePicture } from "@/server/modules/auth/google-profile";

describe("fetchGoogleProfilePicture", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns picture URL from Google userinfo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ picture: "https://lh3.googleusercontent.com/a/abc" }),
      }),
    );

    await expect(fetchGoogleProfilePicture("token-123")).resolves.toBe("https://lh3.googleusercontent.com/a/abc");
  });

  it("returns null when Google userinfo fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
      }),
    );

    await expect(fetchGoogleProfilePicture("token-123")).resolves.toBeNull();
  });

  it("returns null for empty access token", async () => {
    await expect(fetchGoogleProfilePicture("   ")).resolves.toBeNull();
  });
});
