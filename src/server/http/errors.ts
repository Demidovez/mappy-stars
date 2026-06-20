import { NextResponse } from "next/server";

import { API_ERROR } from "@/shared/lib/i18n/error-codes";
import { translateKey } from "@/shared/lib/i18n/translate";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";

import { getRequestLocale } from "./request-locale";

import type { Locale } from "@/shared/lib/i18n/dictionaries";

type AppErrorOptions = {
  detail?: string | string[];
  params?: Record<string, number | string>;
};

/**
 * Mirrors NestJS HttpException bodies: `{ statusCode, message, error, code }` where
 * `message` is localized for the request locale, `code` is a stable i18n key.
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
          : translateKey("en", code, options?.params);

    super(fallbackMessage);
    this.name = "AppError";
    this.status = status;
    this.reason = reason;
    this.code = code;
    this.detail = options?.detail;
    this.params = options?.params;
  }

  localizedMessage(locale: Locale): string | string[] {
    if (this.detail !== undefined) {
      return this.detail;
    }

    return translateKey(locale, this.code, this.params);
  }

  localizedBody(locale: Locale): {
    code: string;
    error: string;
    message: string | string[];
    statusCode: number;
    params?: Record<string, number | string>;
  } {
    return {
      statusCode: this.status,
      message: this.localizedMessage(locale),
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

export function toErrorResponse(err: unknown, locale: Locale = "en"): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json(err.localizedBody(locale), { status: err.status });
  }

  console.error("[api] unhandled error:", err);
  reportUnexpectedError(err, { feature: "api", surface: "server" });

  return NextResponse.json(
    {
      statusCode: 500,
      message: translateKey(locale, API_ERROR.INTERNAL_SERVER_ERROR),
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
      const request = args.find((arg): arg is Request => arg instanceof Request);
      const locale = request ? getRequestLocale(request) : "en";

      return toErrorResponse(err, locale);
    }
  };
}
