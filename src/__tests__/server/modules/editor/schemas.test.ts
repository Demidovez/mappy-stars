import { describe, expect, it } from "vitest";

import {
  hexColor,
  optionalBgImageId,
  projectElementInputSchema,
  updateEditorStateSchema,
} from "@/server/modules/editor/schemas";

describe("hexColor", () => {
  it("accepts 6-digit hex with #", () => {
    expect(hexColor.safeParse("#ff0000").success).toBe(true);
  });

  it("accepts 3-digit hex without #", () => {
    expect(hexColor.safeParse("f00").success).toBe(true);
  });

  it("accepts 8-digit hex with alpha", () => {
    expect(hexColor.safeParse("#ff000080").success).toBe(true);
  });

  it("rejects invalid hex", () => {
    expect(hexColor.safeParse("xyz").success).toBe(false);
  });
});

describe("optionalBgImageId", () => {
  it("accepts null", () => {
    const result = optionalBgImageId.safeParse(null);

    expect(result.success).toBe(true);
  });

  it("accepts undefined", () => {
    const result = optionalBgImageId.safeParse(undefined);

    expect(result.success).toBe(true);
  });

  it("accepts valid UUID", () => {
    const result = optionalBgImageId.safeParse("550e8400-e29b-41d4-a716-446655440000");

    expect(result.success).toBe(true);
  });

  it("accepts Appwrite gallery image id", () => {
    const result = optionalBgImageId.safeParse("674a1b2c00123456789ab");

    expect(result.success).toBe(true);
  });

  it("rejects invalid image id string", () => {
    const result = optionalBgImageId.safeParse("not-a-valid-id!");

    expect(result.success).toBe(false);
  });
});

describe("projectElementInputSchema", () => {
  it("accepts valid element input", () => {
    const result = projectElementInputSchema.safeParse({
      type: "star-map",
      x: 100,
      y: 200,
      width: 600,
      height: 600,
    });

    expect(result.success).toBe(true);
  });

  it("rejects missing required fields", () => {
    const result = projectElementInputSchema.safeParse({ type: "star-map" });

    expect(result.success).toBe(false);
  });

  it("rejects unknown element type", () => {
    const result = projectElementInputSchema.safeParse({
      type: "unknown",
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    });

    expect(result.success).toBe(false);
  });

  it("rejects extra keys due to strict()", () => {
    const result = projectElementInputSchema.safeParse({
      type: "text",
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      extraField: "should not be here",
    });

    expect(result.success).toBe(false);
  });
});

describe("updateEditorStateSchema", () => {
  it("accepts partial update", () => {
    const result = updateEditorStateSchema.safeParse({ name: "New Name" });

    expect(result.success).toBe(true);
  });

  it("accepts full update", () => {
    const result = updateEditorStateSchema.safeParse({
      name: "Test",
      config: {
        width: 2480,
        height: 3508,
        background: { color: "#ffffff" },
        elements: [{ type: "star-map", x: 0, y: 0, width: 600, height: 600 }],
      },
    });

    expect(result.success).toBe(true);
  });

  it("rejects poster dimensions out of range", () => {
    const result = updateEditorStateSchema.safeParse({ config: { width: 0 } });

    expect(result.success).toBe(false);
  });

  it("rejects more than the maximum number of elements", () => {
    const element = { type: "text" as const, x: 0, y: 0, width: 10, height: 10 };

    const result = updateEditorStateSchema.safeParse({
      config: { elements: Array.from({ length: 201 }, () => ({ ...element })) },
    });

    expect(result.success).toBe(false);
  });

  it("rejects a config that exceeds the serialized size cap", () => {
    const huge = "x".repeat(1_100_000);

    const result = updateEditorStateSchema.safeParse({
      config: { elements: [{ type: "text", x: 0, y: 0, width: 10, height: 10, config: { note: huge } }] },
    });

    expect(result.success).toBe(false);
  });
});
