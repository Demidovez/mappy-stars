import { describe, expect, it } from "vitest";

import { isGoogleAvatarUrl, resolveAvatarUrlFromGoogle } from "@/shared/lib/avatar-url";

describe("avatar-url", () => {
  it("detects Google avatar hosts", () => {
    expect(isGoogleAvatarUrl("https://lh3.googleusercontent.com/a/abc")).toBe(true);
    expect(isGoogleAvatarUrl("https://example.com/avatar.png")).toBe(false);
    expect(isGoogleAvatarUrl(null)).toBe(false);
  });

  it("writes Google picture when avatar is empty", () => {
    expect(resolveAvatarUrlFromGoogle(null, "https://lh3.googleusercontent.com/a/abc")).toBe(
      "https://lh3.googleusercontent.com/a/abc",
    );
  });

  it("updates Google picture when existing avatar is from Google", () => {
    expect(
      resolveAvatarUrlFromGoogle("https://lh3.googleusercontent.com/a/old", "https://lh3.googleusercontent.com/a/new"),
    ).toBe("https://lh3.googleusercontent.com/a/new");
  });

  it("does not overwrite custom avatar URLs", () => {
    expect(
      resolveAvatarUrlFromGoogle(
        "https://cdn.mappy-stars.shoomit.com/avatar.png",
        "https://lh3.googleusercontent.com/a/new",
      ),
    ).toBeUndefined();
  });
});
