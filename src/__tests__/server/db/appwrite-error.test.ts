import { AppwriteException } from "node-appwrite";
import { describe, expect, it } from "vitest";

import { isAppwriteNotFound } from "@/server/db/appwrite-error";

describe("isAppwriteNotFound", () => {
  it("returns true for an AppwriteException with code 404", () => {
    expect(isAppwriteNotFound(new AppwriteException("not found", 404))).toBe(true);
  });

  it("returns false for other AppwriteException codes", () => {
    expect(isAppwriteNotFound(new AppwriteException("server error", 500))).toBe(false);
    expect(isAppwriteNotFound(new AppwriteException("unauthorized", 401))).toBe(false);
    expect(isAppwriteNotFound(new AppwriteException("rate limited", 429))).toBe(false);
  });

  it("returns false for a plain Error even with a 404-like shape", () => {
    const error = Object.assign(new Error("not found"), { code: 404 });

    expect(isAppwriteNotFound(error)).toBe(false);
  });

  it("returns false for non-error values", () => {
    expect(isAppwriteNotFound(null)).toBe(false);
    expect(isAppwriteNotFound(undefined)).toBe(false);
    expect(isAppwriteNotFound("404")).toBe(false);
    expect(isAppwriteNotFound({ code: 404 })).toBe(false);
  });
});
