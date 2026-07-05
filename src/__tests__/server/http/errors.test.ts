import { describe, expect, it, vi } from "vitest";

import {
  AppError,
  type AppErrorResponseBody,
  BadGatewayError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InsufficientCreditsError,
  NotFoundError,
  ServiceUnavailableError,
  toErrorResponse,
  TooManyRequestsError,
  UnauthorizedError,
  withErrorHandling,
} from "@/server/http/errors";

const mocks = vi.hoisted(() => ({ reportUnexpectedError: vi.fn() }));

vi.mock("@/shared/lib/sentry-report", () => ({
  reportUnexpectedError: mocks.reportUnexpectedError,
}));

describe("AppError", () => {
  it("creates error with status, code, reason", () => {
    const err = new AppError(400, "TEST_CODE", "Test Reason");

    expect(err.status).toBe(400);
    expect(err.code).toBe("TEST_CODE");
    expect(err.reason).toBe("Test Reason");
    expect(err.message).toBeTruthy();
  });

  it("creates error with detail string", () => {
    const err = new AppError(400, "TEST_CODE", "Test Reason", { detail: "Detailed message" });

    expect(err.detail).toBe("Detailed message");
    expect(err.responseMessage()).toBe("Detailed message");
  });

  it("creates error with detail array", () => {
    const err = new AppError(400, "TEST_CODE", "Test Reason", { detail: ["Field1: error1", "Field2: error2"] });

    expect(Array.isArray(err.detail)).toBe(true);
  });

  it("localizedBody returns expected structure", () => {
    const err = new AppError(404, "NOT_FOUND", "Not Found", { params: { id: "123" } });
    const body = err.responseBody();

    expect(body).toMatchObject({
      statusCode: 404,
      error: "Not Found",
      code: "NOT_FOUND",
    });
    expect(body.params).toEqual({ id: "123" });
  });
});

describe("Error subclasses", () => {
  it("BadRequestError has status 400", () => {
    const err = new BadRequestError();

    expect(err.status).toBe(400);
    expect(err.reason).toBe("Bad Request");
  });

  it("UnauthorizedError has status 401", () => {
    const err = new UnauthorizedError();

    expect(err.status).toBe(401);
  });

  it("ForbiddenError has status 403", () => {
    const err = new ForbiddenError();

    expect(err.status).toBe(403);
  });

  it("NotFoundError has status 404", () => {
    const err = new NotFoundError();

    expect(err.status).toBe(404);
  });

  it("ConflictError has status 409", () => {
    const err = new ConflictError();

    expect(err.status).toBe(409);
  });

  it("InsufficientCreditsError has status 402", () => {
    const err = new InsufficientCreditsError();

    expect(err.status).toBe(402);
  });

  it("TooManyRequestsError has status 429", () => {
    const err = new TooManyRequestsError();

    expect(err.status).toBe(429);
  });

  it("ServiceUnavailableError has status 503", () => {
    const err = new ServiceUnavailableError();

    expect(err.status).toBe(503);
  });

  it("BadGatewayError has status 502", () => {
    const err = new BadGatewayError();

    expect(err.status).toBe(502);
  });
});

describe("toErrorResponse", () => {
  it("returns JSON response for AppError", async () => {
    const err = new NotFoundError();
    const response = toErrorResponse(err);

    expect(response.status).toBe(404);

    const body = (await response.json()) as AppErrorResponseBody;

    expect(body.code).toBeDefined();
    expect(body.statusCode).toBe(404);
  });

  it("returns 500 for unknown errors", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const err = new Error("oops");
    const response = toErrorResponse(err);

    expect(response.status).toBe(500);
    expect(consoleError).toHaveBeenCalledWith("[api] unhandled error:", err);

    const body = (await response.json()) as AppErrorResponseBody;

    expect(body.statusCode).toBe(500);

    consoleError.mockRestore();
  });

  it("captures 5xx AppErrors in Sentry and scrubs internal detail from the response (M10)", async () => {
    mocks.reportUnexpectedError.mockClear();

    const err = new ServiceUnavailableError(undefined, { detail: "internal: upstream secret reason" });
    const response = toErrorResponse(err);

    expect(response.status).toBe(503);
    expect(mocks.reportUnexpectedError).toHaveBeenCalledTimes(1);

    const body = (await response.json()) as AppErrorResponseBody;

    expect(JSON.stringify(body.message)).not.toContain("upstream secret reason");
  });

  it("does not capture 4xx AppErrors and keeps their explanatory detail", async () => {
    mocks.reportUnexpectedError.mockClear();

    const err = new BadRequestError(undefined, { detail: "First and last name are required" });
    const response = toErrorResponse(err);

    expect(response.status).toBe(400);
    expect(mocks.reportUnexpectedError).not.toHaveBeenCalled();

    const body = (await response.json()) as AppErrorResponseBody;

    expect(body.message).toBe("First and last name are required");
  });
});

describe("withErrorHandling", () => {
  it("returns handler result on success", async () => {
    const handler = withErrorHandling(() => Promise.resolve(new Response("OK", { status: 200 })));
    const response = await handler();

    expect(response.status).toBe(200);

    const text = await response.text();

    expect(text).toBe("OK");
  });

  it("catches AppError and returns JSON error", async () => {
    const handler = withErrorHandling(() => Promise.reject(new BadRequestError()));
    const response = await handler();

    expect(response.status).toBe(400);
  });

  it("catches unknown errors and returns 500", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const err = new Error("unexpected");
    const handler = withErrorHandling(() => Promise.reject(err));
    const response = await handler();

    expect(response.status).toBe(500);
    expect(consoleError).toHaveBeenCalledWith("[api] unhandled error:", err);

    consoleError.mockRestore();
  });
});
