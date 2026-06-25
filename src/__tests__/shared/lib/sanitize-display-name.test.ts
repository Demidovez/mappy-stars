import { describe, expect, it } from "vitest";

import {
  isValidDisplayNameBasename,
  sanitizeDisplayNameBasename,
  sanitizeDisplayNameFromUpload,
} from "@/shared/lib/sanitize-display-name";

describe("sanitizeDisplayNameFromUpload", () => {
  it("strips extension and path", () => {
    expect(sanitizeDisplayNameFromUpload("/tmp/holiday photo.JPG")).toBe("holiday photo");
  });

  it("replaces forbidden characters", () => {
    expect(sanitizeDisplayNameFromUpload("bad<>name?.png")).toBe("bad__name_");
  });

  it("falls back to Image for empty result", () => {
    expect(sanitizeDisplayNameFromUpload(".png")).toBe("Image");
  });
});

describe("sanitizeDisplayNameBasename", () => {
  it("cleans basename without stripping extension semantics", () => {
    expect(sanitizeDisplayNameBasename("  my file  ")).toBe("my file");
  });
});

describe("isValidDisplayNameBasename", () => {
  it("accepts valid names", () => {
    expect(isValidDisplayNameBasename("poster-2024")).toBe(true);
  });

  it("rejects empty names", () => {
    expect(isValidDisplayNameBasename("   ")).toBe(false);
  });

  it("rejects forbidden characters", () => {
    expect(isValidDisplayNameBasename("file:name")).toBe(false);
    expect(isValidDisplayNameBasename("file/name")).toBe(false);
  });
});
