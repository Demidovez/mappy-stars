import { describe, expect, it } from "vitest";

import { API_ERROR } from "@/shared/lib/i18n/error-codes";

describe("API_ERROR", () => {
  it("has all error codes as string values", () => {
    const values = Object.values(API_ERROR);

    expect(values.length).toBeGreaterThan(0);

    for (const value of values) {
      expect(typeof value).toBe("string");
      expect(value.startsWith("apiError")).toBe(true);
    }
  });

  it("contains common error codes", () => {
    expect(API_ERROR.NOT_FOUND).toBe("apiErrorNotFound");
    expect(API_ERROR.BAD_REQUEST).toBe("apiErrorBadRequest");
    expect(API_ERROR.INTERNAL_SERVER_ERROR).toBe("apiErrorInternalServerError");
    expect(API_ERROR.VALIDATION_FAILED).toBe("apiErrorValidationFailed");
  });
});
