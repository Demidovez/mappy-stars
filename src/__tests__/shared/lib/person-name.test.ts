import { describe, expect, it } from "vitest";

import {
  derivePersonNameFromEmail,
  getPersonNamePartIssue,
  personNamePartFromEmailSegment,
} from "@/shared/lib/person-name";

describe("personNamePartFromEmailSegment", () => {
  it("title-cases a simple segment", () => {
    expect(personNamePartFromEmailSegment("hello")).toBe("Hello");
  });

  it("removes special characters except hyphens", () => {
    expect(personNamePartFromEmailSegment("nikolaydemidovez+prod10")).toBe("Nikolaydemidovezprod10");
  });

  it("preserves hyphenated segments", () => {
    expect(personNamePartFromEmailSegment("jean-pierre")).toBe("Jean-Pierre");
  });

  it("returns empty string when nothing valid remains", () => {
    expect(personNamePartFromEmailSegment("+++")).toBe("");
  });
});

describe("derivePersonNameFromEmail", () => {
  it("derives first and last name from a standard email", () => {
    expect(derivePersonNameFromEmail("hello@gmail.com")).toEqual({
      firstName: "Hello",
      lastName: "Gmail",
    });
  });

  it("strips plus-addressing before deriving the first name", () => {
    expect(derivePersonNameFromEmail("nikolaydemidovez+prod10@gmail.com")).toEqual({
      firstName: "Nikolaydemidovez",
      lastName: "Gmail",
    });
  });

  it("returns null for empty email", () => {
    expect(derivePersonNameFromEmail("")).toBeNull();
  });

  it("produces values that pass person-name validation", () => {
    const derived = derivePersonNameFromEmail("nikolaydemidovez+prod10@gmail.com");

    if (!derived) {
      throw new Error("expected derived name");
    }

    expect(getPersonNamePartIssue(derived.firstName)).toBeNull();
    expect(getPersonNamePartIssue(derived.lastName)).toBeNull();
  });
});
