import * as Sentry from "@sentry/nextjs";

import { ApiRequestError } from "@/shared/api/http-error";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

type DeliveryChannel = "resend" | "telegram";
type DeliveryFailureKind = "config" | "network";

/** 4xx codes that indicate infra issues — not normal user-facing validation/auth failures. */
const REPORTABLE_CLIENT_ERROR_CODES = new Set<string>([
  API_ERROR.AUTH_OTP_SEND_FAILED,
  API_ERROR.AUTH_REGISTRATION_FAILED,
  API_ERROR.CONTACT_DELIVERY_FAILED,
  API_ERROR.EXPORT_FAILED,
  API_ERROR.IMAGE_UPLOAD_FAILED,
]);

export function isReportableError(error: unknown): boolean {
  if (!(error instanceof ApiRequestError)) {
    return true;
  }

  if (error.status >= 500) {
    return true;
  }

  const code = error.code;

  if (code && REPORTABLE_CLIENT_ERROR_CODES.has(code)) {
    return true;
  }

  return false;
}

export function reportDeliveryFailure({
  channel,
  kind,
}: {
  channel: DeliveryChannel;
  kind: DeliveryFailureKind;
}): void {
  if (kind !== "network") {
    return;
  }

  Sentry.captureMessage(`Lead delivery failed: ${channel}`, {
    level: "error",
    tags: {
      channel,
      feature: "delivery",
      kind,
    },
  });
}

export function reportUnexpectedError(error: unknown, tags?: Record<string, string>): void {
  if (!isReportableError(error)) {
    return;
  }

  Sentry.captureException(error, tags ? { tags } : undefined);
}
