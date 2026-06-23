import { describe, expect, it, vi } from "vitest";

import {
  isAppwriteSdkVersionWarning,
  suppressAppwriteSdkVersionWarnings,
} from "@/server/appwrite/suppress-sdk-version-warnings.mjs";

const APPWRITE_SDK_VERSION_WARNING =
  "Warning: The current SDK is built for Appwrite 1.9.5. However, the current Appwrite server version is 1.9.0. Please downgrade your SDK to match the Appwrite version: https://appwrite.io/docs/sdks";

describe("isAppwriteSdkVersionWarning", () => {
  it("matches the exact Appwrite SDK warning string", () => {
    expect(isAppwriteSdkVersionWarning(APPWRITE_SDK_VERSION_WARNING)).toBe(true);
  });

  it("matches when the warning is followed by extra arguments", () => {
    expect(isAppwriteSdkVersionWarning(APPWRITE_SDK_VERSION_WARNING, { detail: "x" })).toBe(true);
  });

  it("does not match unrelated warnings", () => {
    expect(isAppwriteSdkVersionWarning("Warning: something else")).toBe(false);
    expect(isAppwriteSdkVersionWarning({ message: APPWRITE_SDK_VERSION_WARNING })).toBe(false);
  });
});

describe("suppressAppwriteSdkVersionWarnings", () => {
  it("suppresses the Appwrite SDK warning without mutating extra arguments", () => {
    const originalWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

    suppressAppwriteSdkVersionWarnings();

    console.warn(APPWRITE_SDK_VERSION_WARNING);
    console.warn(APPWRITE_SDK_VERSION_WARNING, { detail: "x" });
    console.warn("Warning: unrelated");

    expect(originalWarn).toHaveBeenCalledTimes(1);
    expect(originalWarn).toHaveBeenCalledWith("Warning: unrelated");

    originalWarn.mockRestore();
  });
});
