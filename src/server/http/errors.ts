import { NextResponse } from "next/server";

import { API_ERROR } from "@/shared/lib/error-codes";
import { API_ERROR_MESSAGES } from "@/shared/lib/error-messages";
import { formatTemplate } from "@/shared/lib/format-template";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";

type AppErrorOptions = {
  detail?: string | string[];
  params?: Record<string, number | string>;
};

export type AppErrorResponseBody = {
  code: string;
  error: string;
  message: string | string[];
  statusCode: number;
  params?: Record<string, number | string>;
};

/** English message for a stable API error code, falling back to the code itself. */
function messageForCode(code: string, params?: Record<string, number | string>): string {
  const template = API_ERROR_MESSAGES[code] ?? code;

  return params ? formatTemplate(template, params) : template;
}

/**
 * Mirrors NestJS HttpException bodies: `{ statusCode, message, error, code }` where
 * `message` is the English text for the stable `code`.
 */
export class AppError extends Error {
  readonly status: number;
  readonly reason: string;
  readonly code: string;
  readonly detail?: string | string[];
  readonly params?: Record<string, number | string>;

  constructor(status: number, code: string, reason: string, options?: AppErrorOptions) {
    const fallbackMessage =
      typeof options?.detail === "string"
        ? options.detail
        : Array.isArray(options?.detail)
          ? options.detail.join("\n")
          : messageForCode(code, options?.params);

    super(fallbackMessage);
    this.name = "AppError";
    this.status = status;
    this.reason = reason;
    this.code = code;
    this.detail = options?.detail;
    this.params = options?.params;
  }

  responseMessage(): string | string[] {
    if (this.detail !== undefined) {
      return this.detail;
    }

    return messageForCode(this.code, this.params);
  }

  responseBody(): AppErrorResponseBody {
    return {
      statusCode: this.status,
      message: this.responseMessage(),
      error: this.reason,
      code: this.code,
      ...(this.params ? { params: this.params } : {}),
    };
  }
}

export class BadRequestError extends AppError {
  constructor(code: string = API_ERROR.BAD_REQUEST, options?: AppErrorOptions) {
    super(400, code, "Bad Request", options);
  }
}

export class UnauthorizedError extends AppError {
  constructor(code: string = API_ERROR.AUTH_UNAUTHORIZED, options?: AppErrorOptions) {
    super(401, code, "Unauthorized", options);
  }
}

export class ForbiddenError extends AppError {
  constructor(code: string = API_ERROR.FORBIDDEN, options?: AppErrorOptions) {
    super(403, code, "Forbidden", options);
  }
}

export class NotFoundError extends AppError {
  constructor(code: string = API_ERROR.NOT_FOUND, options?: AppErrorOptions) {
    super(404, code, "Not Found", options);
  }
}

export class ConflictError extends AppError {
  constructor(code: string = API_ERROR.CONFLICT, options?: AppErrorOptions) {
    super(409, code, "Conflict", options);
  }
}

export class InsufficientCreditsError extends AppError {
  constructor(code: string = API_ERROR.INSUFFICIENT_CREDITS, options?: AppErrorOptions) {
    super(402, code, "Payment Required", options);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(code: string = API_ERROR.TOO_MANY_REQUESTS, options?: AppErrorOptions) {
    super(429, code, "Too Many Requests", options);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(code: string = API_ERROR.SERVICE_UNAVAILABLE, options?: AppErrorOptions) {
    super(503, code, "Service Unavailable", options);
  }
}

export class BadGatewayError extends AppError {
  constructor(code: string = API_ERROR.SERVICE_UNAVAILABLE, options?: AppErrorOptions) {
    super(502, code, "Bad Gateway", options);
  }
}

export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof AppError) {
    // Client-facing 4xx: return the coded body as-is (includes any explanatory `detail`).
    if (err.status < 500) {
      return NextResponse.json(err.responseBody(), { status: err.status });
    }

    // Intentional 5xx are still bugs/outages: capture them in Sentry (the early return here
    // used to hide them), and never leak the internal `detail` — respond with the generic
    // coded message only (M10).
    reportUnexpectedError(err, {
      feature: "api",
      surface: "server",
      code: err.code,
      status: String(err.status),
    });

    return NextResponse.json(
      {
        statusCode: err.status,
        message: messageForCode(err.code),
        error: err.reason,
        code: err.code,
      },
      { status: err.status },
    );
  }

  console.error("[api] unhandled error:", err);
  reportUnexpectedError(err, { feature: "api", surface: "server" });

  return NextResponse.json(
    {
      statusCode: 500,
      message: messageForCode(API_ERROR.INTERNAL_SERVER_ERROR),
      error: "Internal Server Error",
      code: API_ERROR.INTERNAL_SERVER_ERROR,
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
