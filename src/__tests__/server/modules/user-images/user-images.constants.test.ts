import { describe, expect, it } from "vitest";

import {
  extensionForMime,
  matchesDeclaredMime,
  USER_IMAGE_ALLOWED_MIME_TYPES,
  USER_IMAGE_MAX_BYTES,
} from "@/server/modules/user-images/user-images.constants";

const IMAGE_SVG_XML_MIME = "image/svg+xml";

describe("USER_IMAGE_MAX_BYTES", () => {
  it("is 300 MiB (Plus plan ceiling)", () => {
    expect(USER_IMAGE_MAX_BYTES).toBe(300 * 1024 * 1024);
  });
});

describe("USER_IMAGE_ALLOWED_MIME_TYPES", () => {
  it("includes jpeg, png, webp, gif, svg", () => {
    expect(USER_IMAGE_ALLOWED_MIME_TYPES.has("image/jpeg")).toBe(true);
    expect(USER_IMAGE_ALLOWED_MIME_TYPES.has("image/png")).toBe(true);
    expect(USER_IMAGE_ALLOWED_MIME_TYPES.has("image/webp")).toBe(true);
    expect(USER_IMAGE_ALLOWED_MIME_TYPES.has("image/gif")).toBe(true);
    expect(USER_IMAGE_ALLOWED_MIME_TYPES.has(IMAGE_SVG_XML_MIME)).toBe(true);
  });

  it("does not include other types", () => {
    expect(USER_IMAGE_ALLOWED_MIME_TYPES.has("image/bmp")).toBe(false);
  });
});

describe("extensionForMime", () => {
  it("returns correct extension for each mime type", () => {
    expect(extensionForMime("image/jpeg")).toBe("jpg");
    expect(extensionForMime("image/png")).toBe("png");
    expect(extensionForMime("image/webp")).toBe("webp");
    expect(extensionForMime("image/gif")).toBe("gif");
    expect(extensionForMime(IMAGE_SVG_XML_MIME)).toBe("svg");
  });

  it("returns null for unknown types", () => {
    expect(extensionForMime("image/bmp")).toBeNull();
    expect(extensionForMime("application/pdf")).toBeNull();
  });
});

describe("matchesDeclaredMime", () => {
  it("matches JPEG magic bytes", () => {
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

    expect(matchesDeclaredMime(buffer, "image/jpeg")).toBe(true);
  });

  it("matches PNG magic bytes", () => {
    const buffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    expect(matchesDeclaredMime(buffer, "image/png")).toBe(true);
  });

  it("matches GIF magic bytes (87a)", () => {
    const buffer = Buffer.from([0x47, 0x49, 0x46, 0x38, 0x37, 0x61]);

    expect(matchesDeclaredMime(buffer, "image/gif")).toBe(true);
  });

  it("matches GIF magic bytes (89a)", () => {
    const buffer = Buffer.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);

    expect(matchesDeclaredMime(buffer, "image/gif")).toBe(true);
  });

  it("matches WEBP magic bytes", () => {
    const buffer = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);

    expect(matchesDeclaredMime(buffer, "image/webp")).toBe(true);
  });

  it("matches SVG markup", () => {
    const buffer = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>', "utf8");

    expect(matchesDeclaredMime(buffer, IMAGE_SVG_XML_MIME)).toBe(true);
  });

  it("matches SVG with XML prolog", () => {
    const buffer = Buffer.from('<?xml version="1.0"?><svg></svg>', "utf8");

    expect(matchesDeclaredMime(buffer, IMAGE_SVG_XML_MIME)).toBe(true);
  });

  it("rejects non-SVG content for image/svg+xml", () => {
    const buffer = Buffer.from([0xff, 0xd8, 0xff]);

    expect(matchesDeclaredMime(buffer, IMAGE_SVG_XML_MIME)).toBe(false);
  });

  it("returns false for mismatched mime", () => {
    const buffer = Buffer.from([0xff, 0xd8, 0xff]);

    expect(matchesDeclaredMime(buffer, "image/png")).toBe(false);
  });

  it("returns false for unknown mime type", () => {
    const buffer = Buffer.from([0x00, 0x01]);

    expect(matchesDeclaredMime(buffer, "image/bmp")).toBe(false);
  });

  it("returns false for empty buffer", () => {
    const buffer = Buffer.from([]);

    expect(matchesDeclaredMime(buffer, "image/jpeg")).toBe(false);
  });
});
