import * as Sentry from "@sentry/nextjs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiRequestError } from "@/shared/api/http-error";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";
import { isReportableError, reportUnexpectedError } from "@/shared/lib/sentry-report";

vi.mock("@sentry/nextjs", () => ({
  captureException: vi.fn(),
  captureMessage: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("isReportableError", () => {
  it("reports non-API errors", () => {
    expect(isReportableError(new Error("network failed"))).toBe(true);
    expect(isReportableError("oops")).toBe(true);
  });

  it("skips expected client auth errors", () => {
    expect(
      isReportableError(
        new ApiRequestError("Invalid or expired sign-in code", 401, {
          code: API_ERROR.AUTH_OTP_INVALID,
        }),
      ),
    ).toBe(false);

    expect(
      isReportableError(
        new ApiRequestError("This email is linked to a different profile", 409, {
          code: API_ERROR.ACCOUNT_EMAIL_LINKED,
        }),
      ),
    ).toBe(false);
  });

  it("reports server errors from the API client", () => {
    expect(
      isReportableError(
        new ApiRequestError("Internal Server Error", 500, {
          code: API_ERROR.INTERNAL_SERVER_ERROR,
        }),
      ),
    ).toBe(true);
  });

  it("reports operational 4xx failures", () => {
    expect(
      isReportableError(
        new ApiRequestError("Failed to send sign-in code", 400, {
          code: API_ERROR.AUTH_OTP_SEND_FAILED,
        }),
      ),
    ).toBe(true);
  });
});

describe("reportUnexpectedError", () => {
  it("does not report expected client API errors", () => {
    reportUnexpectedError(
      new ApiRequestError("Invalid or expired sign-in code", 401, {
        code: API_ERROR.AUTH_OTP_INVALID,
      }),
      { feature: "auth" },
    );

    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("reports unexpected errors with tags", () => {
    const error = new Error("something broke");

    reportUnexpectedError(error, { feature: "contact" });
    expect(Sentry.captureException).toHaveBeenCalledWith(error, { tags: { feature: "contact" } });
  });

  it("reports operational API failures", () => {
    const error = new ApiRequestError("Failed to send sign-in code", 400, {
      code: API_ERROR.AUTH_OTP_SEND_FAILED,
    });

    reportUnexpectedError(error, { feature: "auth" });
    expect(Sentry.captureException).toHaveBeenCalledWith(error, { tags: { feature: "auth" } });
  });
});
