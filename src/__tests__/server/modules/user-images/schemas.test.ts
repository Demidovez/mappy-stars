import { describe, expect, it } from "vitest";

import { updateUserImageSchema } from "@/server/modules/user-images/schemas";

describe("updateUserImageSchema", () => {
  it("accepts valid display name", () => {
    const result = updateUserImageSchema.safeParse({ displayName: "My Image" });

    expect(result.success).toBe(true);
  });

  it("rejects empty display name", () => {
    const result = updateUserImageSchema.safeParse({ displayName: "" });

    expect(result.success).toBe(false);
  });

  it("rejects extra fields due to strict", () => {
    const result = updateUserImageSchema.safeParse({ displayName: "Name", extra: "field" });

    expect(result.success).toBe(false);
  });
});
