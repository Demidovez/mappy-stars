import { describe, expect, it } from "vitest";

import { normalizeEmail } from "@/server/modules/users/normalize-email";

const NORMALIZED_EMAIL = "test@example.com";

describe("normalizeEmail", () => {
  it("lowercases the email", () => {
    expect(normalizeEmail("Test@Example.com")).toBe(NORMALIZED_EMAIL);
  });

  it("trims whitespace", () => {
    expect(normalizeEmail(`  ${NORMALIZED_EMAIL}  `)).toBe(NORMALIZED_EMAIL);
  });

  it("handles already normalized email", () => {
    expect(normalizeEmail(NORMALIZED_EMAIL)).toBe(NORMALIZED_EMAIL);
  });
});
