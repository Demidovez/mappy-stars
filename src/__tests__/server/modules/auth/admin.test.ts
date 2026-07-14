import { afterEach, describe, expect, it } from "vitest";

import { ForbiddenError } from "@/server/http/errors";
import { assertAdmin, isAdminUserId } from "@/server/modules/auth/admin";

describe("isAdminUserId", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns true only for the configured admin id", () => {
    process.env.ADMIN_USER_ID = "admin-123";

    expect(isAdminUserId("admin-123")).toBe(true);
    expect(isAdminUserId("other-user")).toBe(false);
  });

  it("returns false when admin id is not configured", () => {
    delete process.env.ADMIN_USER_ID;

    expect(isAdminUserId("admin-123")).toBe(false);
  });
});

describe("assertAdmin", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("throws ForbiddenError for non-admin users", () => {
    process.env.ADMIN_USER_ID = "admin-123";

    expect(() => assertAdmin("other-user")).toThrow(ForbiddenError);
  });

  it("does not throw for the configured admin user", () => {
    process.env.ADMIN_USER_ID = "admin-123";

    expect(() => assertAdmin("admin-123")).not.toThrow();
  });
});
