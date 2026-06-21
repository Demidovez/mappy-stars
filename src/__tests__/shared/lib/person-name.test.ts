import { describe, expect, it } from "vitest";

import { getPersonNamePartIssue, isValidPersonNamePart } from "@/shared/lib/person-name";

describe("getPersonNamePartIssue", () => {
  it("returns null for valid names", () => {
    expect(getPersonNamePartIssue("John")).toBeNull();
    expect(getPersonNamePartIssue("Sara")).toBeNull();
    expect(getPersonNamePartIssue("Анна")).toBeNull();
  });

  it("returns 'empty' for blank input", () => {
    expect(getPersonNamePartIssue("")).toBe("empty");
    expect(getPersonNamePartIssue("   ")).toBe("empty");
  });

  it("returns 'too_long' for names exceeding 64 chars", () => {
    expect(getPersonNamePartIssue("a".repeat(65))).toBe("too_long");
  });

  it("returns 'invalid_characters' for names with special chars", () => {
    expect(getPersonNamePartIssue("John@")).toBe("invalid_characters");
    expect(getPersonNamePartIssue("John!")).toBe("invalid_characters");
    expect(getPersonNamePartIssue("John+")).toBe("invalid_characters");
  });

  it("trims whitespace before validation", () => {
    expect(getPersonNamePartIssue("  John  ")).toBeNull();
  });
});

describe("isValidPersonNamePart", () => {
  it("returns true for valid names", () => {
    expect(isValidPersonNamePart("John")).toBe(true);
  });

  it("returns false for invalid names", () => {
    expect(isValidPersonNamePart("")).toBe(false);
  });
});
