import { ApiRequestError } from "@/shared/api/http-error";

import { API_ERROR } from "./error-codes";
import { API_ERROR_MESSAGES } from "./error-messages";
import { formatTemplate } from "./format-template";

function extractApiErrorCode(body: unknown): string | undefined {
  if (!body || typeof body !== "object") {
    return undefined;
  }

  const code = (body as Record<string, unknown>).code;

  return typeof code === "string" && code.trim() ? code : undefined;
}

function extractApiErrorParams(body: unknown): Record<string, number | string> | undefined {
  if (!body || typeof body !== "object") {
    return undefined;
  }

  const raw = (body as Record<string, unknown>).params;

  if (!raw || typeof raw !== "object") {
    return undefined;
  }

  const params: Record<string, number | string> = {};

  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string" || typeof value === "number") {
      params[key] = value;
    }
  }

  return Object.keys(params).length > 0 ? params : undefined;
}

/** English message for a known API error code, or undefined if the code is unknown. */
export function messageForApiErrorCode(code: string, params?: Record<string, number | string>): string | undefined {
  const template = API_ERROR_MESSAGES[code];

  if (template === undefined) {
    return undefined;
  }

  return params ? formatTemplate(template, params) : template;
}

/** Resolve a user-visible message from an API or client error. */
export function resolveApiErrorMessage(
  err: unknown,
  fallbackMessage: string = API_ERROR_MESSAGES[API_ERROR.REQUEST_FAILED] ?? "Request failed",
): string {
  if (err instanceof ApiRequestError) {
    const code = err.code ?? extractApiErrorCode(err.body);
    const params = err.params ?? extractApiErrorParams(err.body);

    if (code) {
      const message = messageForApiErrorCode(code, params);

      if (message !== undefined) {
        return message;
      }
    }

    if (err.message.trim()) {
      return err.message;
    }
  }

  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }

  return fallbackMessage;
}

/** Optional toast description when the API returns extra detail beyond the title message. */
export function resolveApiErrorDescription(err: unknown, titleMessage: string): string | undefined {
  if (!(err instanceof ApiRequestError)) {
    return undefined;
  }

  const title = resolveApiErrorMessage(err, titleMessage);
  const code = err.code ?? extractApiErrorCode(err.body);
  const codeMessage = code ? messageForApiErrorCode(code, err.params ?? extractApiErrorParams(err.body)) : undefined;

  if (codeMessage !== undefined && title === codeMessage) {
    return undefined;
  }

  if (err.message.trim() && err.message !== title) {
    return err.message;
  }

  return undefined;
}
