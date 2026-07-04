import { describe, expect, it } from "vitest";

import { otpSendSchema, otpVerifySchema, profileNameSchema } from "@/server/modules/auth/schemas";

describe("otpSendSchema", () => {
  it("accepts valid email", () => {
    const result = otpSendSchema.safeParse({ email: "test@example.com" });

    expect(result.success).toBe(true);
  });

  it("transforms email to lowercase", () => {
    const result = otpSendSchema.safeParse({ email: "Test@Example.com" });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.email).toBe("test@example.com");
    }
  });

  it("rejects invalid email", () => {
    const result = otpSendSchema.safeParse({ email: "invalid" });

    expect(result.success).toBe(false);
  });
});

describe("otpVerifySchema", () => {
  it("accepts valid login intent", () => {
    const result = otpVerifySchema.safeParse({
      intent: "login",
      otp: "123456",
      userId: "user_abc",
    });

    expect(result.success).toBe(true);
  });

  it("accepts valid register intent with names", () => {
    const result = otpVerifySchema.safeParse({
      intent: "register",
      otp: "123456",
      userId: "user_abc",
      firstName: "John",
      lastName: "Doe",
    });

    expect(result.success).toBe(true);
  });

  it("rejects non-6-digit OTP", () => {
    const result = otpVerifySchema.safeParse({
      intent: "login",
      otp: "12345",
      userId: "user_abc",
    });

    expect(result.success).toBe(false);
  });

  it("rejects the removed account-enumeration field (M6, strict schema)", () => {
    const result = otpVerifySchema.safeParse({
      intent: "login",
      otp: "123456",
      userId: "user_abc",
      accountExistedAtSend: true,
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid intent", () => {
    const result = otpVerifySchema.safeParse({
      intent: "unknown",
      otp: "123456",
      userId: "user_abc",
    });

    expect(result.success).toBe(false);
  });
});

describe("profileNameSchema", () => {
  it("accepts valid names", () => {
    const result = profileNameSchema.safeParse({ firstName: "John", lastName: "Doe" });

    expect(result.success).toBe(true);
  });

  it("rejects names with special characters", () => {
    const result = profileNameSchema.safeParse({ firstName: "John@", lastName: "Doe" });

    expect(result.success).toBe(false);
  });
});
