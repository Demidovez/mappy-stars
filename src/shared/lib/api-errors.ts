import { ApiRequestError } from "@/shared/api/http-error";

import { API_ERROR } from "./i18n/error-codes";
import { translateKey } from "./i18n/translate";

import type { Locale } from "./i18n/dictionaries";

type TranslateFn = (key: string) => string;

export type ApiErrorResolverContext = {
  locale: Locale;
  t: TranslateFn;
};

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

function resolveCodedApiErrorMessage(
  code: string,
  params: Record<string, number | string> | undefined,
  locale: Locale,
  t: TranslateFn,
): string {
  const translated = translateKey(locale, code, params);

  if (translated !== code) {
    return translated;
  }

  return t(code);
}

/** Resolve a user-visible message from an API or client error. */
export function resolveApiErrorMessage(
  err: unknown,
  { locale, t }: ApiErrorResolverContext,
  fallbackKey: string = API_ERROR.REQUEST_FAILED,
): string {
  if (err instanceof ApiRequestError) {
    const code = err.code ?? extractApiErrorCode(err.body);
    const params = err.params ?? extractApiErrorParams(err.body);

    if (code) {
      return resolveCodedApiErrorMessage(code, params, locale, t);
    }

    if (err.message.trim()) {
      return err.message;
    }
  }

  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }

  return t(fallbackKey);
}

/** Optional toast description when the API returns extra detail beyond the title code. */
export function resolveApiErrorDescription(
  err: unknown,
  context: ApiErrorResolverContext,
  titleKey: string,
): string | undefined {
  if (!(err instanceof ApiRequestError)) {
    return undefined;
  }

  const title = resolveApiErrorMessage(err, context, titleKey);
  const code = err.code ?? extractApiErrorCode(err.body);

  if (
    code &&
    title ===
      resolveCodedApiErrorMessage(code, err.params ?? extractApiErrorParams(err.body), context.locale, context.t)
  ) {
    return undefined;
  }

  if (err.message.trim() && err.message !== title) {
    return err.message;
  }

  return undefined;
}

export function localizeApiErrorCode(code: string, locale: Locale, params?: Record<string, number | string>): string {
  return translateKey(locale, code, params);
}
