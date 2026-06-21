import { describe, expect, it } from "vitest";

import { createExportSchema } from "@/server/modules/export/schemas";

describe("createExportSchema", () => {
  it("accepts png format", () => {
    const result = createExportSchema.safeParse({ format: "png" });

    expect(result.success).toBe(true);
  });

  it("accepts pdf format", () => {
    const result = createExportSchema.safeParse({ format: "pdf" });

    expect(result.success).toBe(true);
  });

  it("rejects unknown format", () => {
    const result = createExportSchema.safeParse({ format: "gif" });

    expect(result.success).toBe(false);
  });

  it("rejects empty body", () => {
    const result = createExportSchema.safeParse({});

    expect(result.success).toBe(false);
  });
});
