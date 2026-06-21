import { describe, expect, it } from "vitest";

import {
  DEFAULT_AVATAR_COLOR,
  displayNameFromEmailLocalPart,
  formatPersonName,
  getUserInitials,
  normalizeComparableDisplayName,
  pickRandomAvatarColor,
  resolveUserAvatarColor,
} from "@/shared/lib/user-avatar";

const JOHN_EMAIL = "john@example.com";

describe("pickRandomAvatarColor", () => {
  it("returns a valid hex color", () => {
    const color = pickRandomAvatarColor();

    expect(color).toMatch(/^#[0-9a-f]{6}$/i);
  });
});

describe("resolveUserAvatarColor", () => {
  it("returns the color when provided", () => {
    expect(resolveUserAvatarColor("#ff0000")).toBe("#ff0000");
  });

  it("returns default color for null", () => {
    expect(resolveUserAvatarColor(null)).toBe(DEFAULT_AVATAR_COLOR);
  });

  it("returns default color for undefined", () => {
    expect(resolveUserAvatarColor(undefined)).toBe(DEFAULT_AVATAR_COLOR);
  });
});

describe("displayNameFromEmailLocalPart", () => {
  it("capitalizes first letter", () => {
    expect(displayNameFromEmailLocalPart(JOHN_EMAIL)).toBe("John");
  });

  it("returns empty string for empty input", () => {
    expect(displayNameFromEmailLocalPart("")).toBe("");
  });

  it("handles email without @", () => {
    expect(displayNameFromEmailLocalPart("john")).toBe("John");
  });
});

describe("formatPersonName", () => {
  it("formats first and last name", () => {
    expect(formatPersonName("John", "Doe")).toBe("John Doe");
  });

  it("returns just first name", () => {
    expect(formatPersonName("John")).toBe("John");
  });

  it("trims whitespace", () => {
    expect(formatPersonName("  John  ", "  Doe  ")).toBe("John Doe");
  });

  it("returns undefined when both are empty", () => {
    expect(formatPersonName("", "")).toBeUndefined();
    expect(formatPersonName()).toBeUndefined();
  });
});

describe("getUserInitials", () => {
  it("extracts initials from two-part name", () => {
    expect(getUserInitials("John Doe", JOHN_EMAIL)).toBe("JD");
  });

  it("uses first 2 chars of single-part name", () => {
    expect(getUserInitials("John", JOHN_EMAIL)).toBe("JO");
  });

  it("falls back to email local part when name is null", () => {
    expect(getUserInitials(null, JOHN_EMAIL)).toBe("JO");
  });

  it("falls back to email local part when name is undefined", () => {
    expect(getUserInitials(undefined, JOHN_EMAIL)).toBe("JO");
  });

  it("returns '?' when nothing is available", () => {
    expect(getUserInitials(null, "")).toBe("?");
  });
});

describe("normalizeComparableDisplayName", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeComparableDisplayName("  John   Doe  ")).toBe("John Doe");
  });

  it("handles null", () => {
    expect(normalizeComparableDisplayName(null)).toBe("");
  });
});
