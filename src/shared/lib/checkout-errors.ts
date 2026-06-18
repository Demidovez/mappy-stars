import { ApiRequestError } from "@/shared/api/http-error";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";

/** User-visible toast subtitle for checkout failures (never exposes MoR/vendor details). */
export type CheckoutFailureToast = { description?: string };

/** Thrown when overlay checkout cannot open; message is for logs only, not UI. */
export class CheckoutUnavailableError extends Error {
  constructor(detail?: string) {
    super("Checkout unavailable");
    this.name = "CheckoutUnavailableError";

    if (detail) {
      console.error("[billing] checkout unavailable:", detail);
    }
  }
}

const USER_FACING_API_STATUSES = new Set([400, 402, 409]);

/** User-visible toast subtitle for checkout failures (never exposes MoR/vendor details). */
export function resolveCheckoutFailureToast(err: unknown): CheckoutFailureToast {
  if (err instanceof CheckoutUnavailableError) {
    return {};
  }

  if (err instanceof ApiRequestError && USER_FACING_API_STATUSES.has(err.status)) {
    return { description: err.message };
  }

  return {};
}

export function reportCheckoutFailure(err: unknown, context: Record<string, string>): void {
  if (err instanceof CheckoutUnavailableError) {
    return;
  }

  if (err instanceof ApiRequestError && USER_FACING_API_STATUSES.has(err.status)) {
    return;
  }

  reportUnexpectedError(err, { feature: "billing", surface: "client", ...context });
}
