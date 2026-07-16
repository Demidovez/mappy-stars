import { describe, expect, it } from "vitest";

import { submitContactSchema } from "@/server/modules/contact/schemas";

describe("submitContactSchema", () => {
  it("accepts a minimal valid submission", () => {
    const result = submitContactSchema.safeParse({
      contact: "user@example.com",
      message: "Hello, I have a question.",
    });

    expect(result.success).toBe(true);
  });

  it("accepts the honeypot company field so bots can fill it", () => {
    const result = submitContactSchema.safeParse({
      company: "Totally Real Inc",
      contact: "user@example.com",
      message: "Hello",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.company).toBe("Totally Real Inc");
    }
  });

  it("accepts every known origin value", () => {
    for (const origin of [
      "canvas_frame_shape_request",
      "divider_shape_request",
      "editor",
      "error_page",
      "home",
      "star_map_frame_request",
    ]) {
      const result = submitContactSchema.safeParse({ contact: "a", message: "b", origin });

      expect(result.success).toBe(true);
    }
  });

  it("rejects an unknown origin", () => {
    const result = submitContactSchema.safeParse({ contact: "a", message: "b", origin: "spam_bot" });

    expect(result.success).toBe(false);
  });

  it("rejects an empty contact", () => {
    const result = submitContactSchema.safeParse({ contact: "", message: "Hello" });

    expect(result.success).toBe(false);
  });

  it("rejects an empty message", () => {
    const result = submitContactSchema.safeParse({ contact: "user@example.com", message: "" });

    expect(result.success).toBe(false);
  });

  it("rejects a message over 3000 characters", () => {
    const result = submitContactSchema.safeParse({ contact: "a", message: "x".repeat(3001) });

    expect(result.success).toBe(false);
  });

  it("rejects a contact over 100 characters", () => {
    const result = submitContactSchema.safeParse({ contact: "a".repeat(101), message: "Hello" });

    expect(result.success).toBe(false);
  });

  it("rejects unknown keys (strict schema)", () => {
    const result = submitContactSchema.safeParse({ contact: "a", message: "b", subject: "Hi" });

    expect(result.success).toBe(false);
  });
});
