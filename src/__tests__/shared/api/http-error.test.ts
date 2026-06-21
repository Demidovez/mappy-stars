import { describe, expect, it } from "vitest";

import { ApiRequestError, toErrorMessage } from "@/shared/api/http-error";

describe("ApiRequestError", () => {
  it("creates error with status and body", () => {
    const err = new ApiRequestError("Not found", 404, { code: "NOT_FOUND" });

    expect(err.status).toBe(404);
    expect(err.code).toBe("NOT_FOUND");
    expect(err.message).toBe("Not found");
  });

  it("extracts code from response body", () => {
    const err = new ApiRequestError("Error", 400, { code: "BAD_REQUEST" });

    expect(err.code).toBe("BAD_REQUEST");
  });

  it("extracts params from response body", () => {
    const err = new ApiRequestError("Error", 400, {
      code: "ERROR",
      params: { maxMb: 50 },
    });

    expect(err.params).toEqual({ maxMb: 50 });
  });
});

describe("toErrorMessage", () => {
  it("extracts string message from body", () => {
    expect(toErrorMessage({ message: "Hello" }, "fallback")).toBe("Hello");
  });

  it("extracts array message from body", () => {
    expect(toErrorMessage({ message: ["Error 1", "Error 2"] }, "fallback")).toBe("Error 1\nError 2");
  });

  it("falls back to error field", () => {
    expect(toErrorMessage({ error: "Server Error" }, "fallback")).toBe("Server Error");
  });

  it("returns fallback for non-object body", () => {
    expect(toErrorMessage(null, "fallback")).toBe("fallback");
    expect(toErrorMessage("string", "fallback")).toBe("fallback");
  });

  it("returns fallback when no message found", () => {
    expect(toErrorMessage({}, "fallback")).toBe("fallback");
  });
});
