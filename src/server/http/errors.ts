import { NextResponse } from "next/server";

import { reportUnexpectedError } from "@/shared/lib/sentry-report";

/**
 * Mirrors NestJS HttpException bodies: `{ statusCode, message, error }` where
 * `message` is a string (or string[] for validation) and `error` is the HTTP
 * reason phrase. The frontend's `toErrorMessage` reads `message` then `error`.
 */
export class AppError extends Error {
  readonly status: number;
  readonly reason: string;
  readonly messages: string | string[];

  constructor(status: number, message: string | string[], reason: string) {
    super(Array.isArray(message) ? message.join("\n") : message);
    this.name = "AppError";
    this.status = status;
    this.reason = reason;
    this.messages = message;
  }

  get body(): {
    error: string;
    message: string | string[];
    statusCode: number;
  } {
    return {
      statusCode: this.status,
      message: this.messages,
      error: this.reason,
    };
  }
}

export class BadRequestError extends AppError {
  constructor(message: string | string[] = "Bad Request") {
    super(400, message, "Bad Request");
  }
}
export class UnauthorizedError extends AppError {
  constructor(message: string | string[] = "Unauthorized") {
    super(401, message, "Unauthorized");
  }
}
export class ForbiddenError extends AppError {
  constructor(message: string | string[] = "Forbidden") {
    super(403, message, "Forbidden");
  }
}
export class NotFoundError extends AppError {
  constructor(message: string | string[] = "Not Found") {
    super(404, message, "Not Found");
  }
}
export class ConflictError extends AppError {
  constructor(message: string | string[] = "Conflict") {
    super(409, message, "Conflict");
  }
}
export class InsufficientCreditsError extends AppError {
  constructor(message: string | string[] = "Not enough credits") {
    super(402, message, "Payment Required");
  }
}
export class TooManyRequestsError extends AppError {
  constructor(message: string | string[] = "ThrottlerException: Too Many Requests") {
    super(429, message, "Too Many Requests");
  }
}
export class ServiceUnavailableError extends AppError {
  constructor(message: string | string[] = "Service Unavailable") {
    super(503, message, "Service Unavailable");
  }
}
export class BadGatewayError extends AppError {
  constructor(message: string | string[] = "Bad Gateway") {
    super(502, message, "Bad Gateway");
  }
}

export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json(err.body, { status: err.status });
  }

  console.error("[api] unhandled error:", err);
  reportUnexpectedError(err, { feature: "api", surface: "server" });

  return NextResponse.json(
    {
      statusCode: 500,
      message: "Internal Server Error",
      error: "Internal Server Error",
    },
    { status: 500 },
  );
}

/**
 * Wraps a route handler so thrown AppErrors become the matching JSON response.
 * Usage: export const POST = withErrorHandling(async (req) => { ... })
 */
export function withErrorHandling<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args: Args) => {
    try {
      return await handler(...args);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}
