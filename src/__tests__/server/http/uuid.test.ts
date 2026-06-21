import { describe, expect, it } from "vitest";

import { parseUuidParam } from "@/server/http/uuid";

describe("parseUuidParam", () => {
  it("accepts valid UUID", () => {
    expect(parseUuidParam("550e8400-e29b-41d4-a716-446655440000")).toBe("550e8400-e29b-41d4-a716-446655440000");
  });

  it("accepts uppercase UUID", () => {
    expect(parseUuidParam("550E8400-E29B-41D4-A716-446655440000")).toBe("550E8400-E29B-41D4-A716-446655440000");
  });

  it("throws BadRequestError for invalid UUID", () => {
    expect(() => parseUuidParam("not-a-uuid")).toThrow();
    expect(() => parseUuidParam("")).toThrow();
    expect(() => parseUuidParam("550e8400-e29b-41d4-a716")).toThrow();
  });
});
