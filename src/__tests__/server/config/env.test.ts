import { afterEach, describe, expect, it } from "vitest";

import { getEnv, getEnvBool, getEnvNumber, requireEnv } from "@/server/config/env";

describe("getEnv", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns value when set", () => {
    process.env.TEST_VAR = "hello";
    expect(getEnv("TEST_VAR")).toBe("hello");
  });

  it("returns undefined when not set", () => {
    delete process.env.NONEXISTENT_VAR;
    expect(getEnv("NONEXISTENT_VAR")).toBeUndefined();
  });
});

describe("requireEnv", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns value when set", () => {
    process.env.REQUIRED_VAR = "value";
    expect(requireEnv("REQUIRED_VAR")).toBe("value");
  });

  it("throws when not set", () => {
    delete process.env.MISSING_VAR;
    expect(() => requireEnv("MISSING_VAR")).toThrow("Missing required environment variable: MISSING_VAR");
  });

  it("throws when empty string", () => {
    process.env.EMPTY_VAR = "";
    expect(() => requireEnv("EMPTY_VAR")).toThrow();
  });
});

describe("getEnvNumber", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns parsed number", () => {
    process.env.NUM_VAR = "42";
    expect(getEnvNumber("NUM_VAR", 0)).toBe(42);
  });

  it("returns fallback when not set", () => {
    delete process.env.NUM_VAR;
    expect(getEnvNumber("NUM_VAR", 10)).toBe(10);
  });

  it("returns fallback for invalid number", () => {
    process.env.NUM_VAR = "not-a-number";
    expect(getEnvNumber("NUM_VAR", 10)).toBe(10);
  });
});

describe("getEnvBool", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns true for 'true'", () => {
    process.env.BOOL_VAR = "true";
    expect(getEnvBool("BOOL_VAR")).toBe(true);
  });

  it("returns true for '1'", () => {
    process.env.BOOL_VAR = "1";
    expect(getEnvBool("BOOL_VAR")).toBe(true);
  });

  it("returns false for other values", () => {
    process.env.BOOL_VAR = "false";
    expect(getEnvBool("BOOL_VAR")).toBe(false);
    process.env.BOOL_VAR = "0";
    expect(getEnvBool("BOOL_VAR")).toBe(false);
    process.env.BOOL_VAR = "yes";
    expect(getEnvBool("BOOL_VAR")).toBe(false);
  });
});
