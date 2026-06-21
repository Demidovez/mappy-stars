import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveGoogleAvatarUrlForUser } from "@/server/modules/auth/google-avatar";
import { fetchGoogleProfilePicture } from "@/server/modules/auth/google-profile";

const getSession = vi.fn();
const listIdentities = vi.fn();

vi.mock("@/server/appwrite/client", () => ({
  getServerAccountWithSession: () => ({
    getSession,
  }),
  getServerUsers: () => ({
    listIdentities,
  }),
}));

vi.mock("@/server/modules/auth/google-profile", () => ({
  fetchGoogleProfilePicture: vi.fn(),
}));

describe("resolveGoogleAvatarUrlForUser", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("uses provider token from OAuth session", async () => {
    getSession.mockResolvedValue({
      provider: "google",
      providerAccessToken: "session-token",
    });
    vi.mocked(fetchGoogleProfilePicture).mockResolvedValue("https://lh3.googleusercontent.com/a/abc");

    await expect(resolveGoogleAvatarUrlForUser("user-1", { $id: "sess-1", secret: "secret-1" })).resolves.toBe(
      "https://lh3.googleusercontent.com/a/abc",
    );

    expect(getSession).toHaveBeenCalledWith({ sessionId: "sess-1" });
    expect(listIdentities).not.toHaveBeenCalled();
    expect(fetchGoogleProfilePicture).toHaveBeenCalledWith("session-token");
  });

  it("falls back to Google identity when session has no provider token", async () => {
    getSession.mockResolvedValue({
      provider: "google",
      providerAccessToken: "",
    });
    listIdentities.mockResolvedValue({
      identities: [{ providerAccessToken: "identity-token" }],
    });
    vi.mocked(fetchGoogleProfilePicture).mockResolvedValue("https://lh3.googleusercontent.com/a/def");

    await expect(resolveGoogleAvatarUrlForUser("user-1", { $id: "sess-1", secret: "secret-1" })).resolves.toBe(
      "https://lh3.googleusercontent.com/a/def",
    );

    expect(listIdentities).toHaveBeenCalled();
    expect(fetchGoogleProfilePicture).toHaveBeenCalledWith("identity-token");
  });

  it("loads avatar from identities when no session is provided", async () => {
    listIdentities.mockResolvedValue({
      identities: [{ providerAccessToken: "identity-token" }],
    });
    vi.mocked(fetchGoogleProfilePicture).mockResolvedValue("https://lh3.googleusercontent.com/a/ghi");

    await expect(resolveGoogleAvatarUrlForUser("user-1")).resolves.toBe("https://lh3.googleusercontent.com/a/ghi");

    expect(getSession).not.toHaveBeenCalled();
    expect(fetchGoogleProfilePicture).toHaveBeenCalledWith("identity-token");
  });

  it("returns undefined when no Google token is available", async () => {
    getSession.mockRejectedValue(new Error("session unavailable"));
    listIdentities.mockResolvedValue({ identities: [] });

    await expect(
      resolveGoogleAvatarUrlForUser("user-1", { $id: "sess-1", secret: "secret-1" }),
    ).resolves.toBeUndefined();

    expect(fetchGoogleProfilePicture).not.toHaveBeenCalled();
  });
});
