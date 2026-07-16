import * as Sentry from "@sentry/nextjs";

import { AppError } from "@/server/http/errors";
import { getFreemius } from "@/server/lib/freemius";
import { revokePurchaseFromWebhook } from "@/server/modules/billing/billing-service";
import { fulfillFreemiusLicense } from "@/server/modules/billing/freemius-fulfillment";

/**
 * Re-throw transient failures (5xx / unexpected) so the SDK responds 500 and
 * Freemius retries delivery. Swallow deliberate 4xx app errors (unknown plan,
 * email not matched, etc.) — retrying those never succeeds and only adds noise.
 */
function rethrowIfRetryable(error: unknown, context: Record<string, string>): void {
  const message = error instanceof Error ? error.message : String(error);

  if (error instanceof AppError && error.status < 500) {
    // Permanent = "customer paid, got nothing" (email didn't match an account,
    // plan id changed on Freemius, etc.). We ack 200 so Freemius stops retrying,
    // but this needs a human — surface it to Sentry, not just container stdout.
    console.error("[freemius-webhook] permanent failure (not retried)", { ...context, message });
    Sentry.captureException(error, {
      level: "error",
      tags: { feature: "billing", stage: "webhook", op: context.op ?? "unknown" },
      extra: { ...context, message },
    });

    return;
  }

  console.error("[freemius-webhook] transient failure (will retry)", { ...context, message });

  throw error;
}

async function handleLicenseCreated(licenseId: string): Promise<void> {
  try {
    await fulfillFreemiusLicense(licenseId);
  } catch (error) {
    rethrowIfRetryable(error, { licenseId, op: "fulfillment" });
  }
}

async function handleLicenseDeleted(licenseId: string): Promise<void> {
  try {
    await revokePurchaseFromWebhook(licenseId);
  } catch (error) {
    rethrowIfRetryable(error, { licenseId, op: "revoke" });
  }
}

export function createFreemiusWebhookListener() {
  const freemius = getFreemius();

  const listener = freemius.webhook.createListener({
    onError: (error) => {
      console.error("[freemius-webhook] listener error", error);

      return Promise.resolve();
    },
  });

  listener.on("license.created", async ({ data }) => {
    if (data.license_id) {
      await handleLicenseCreated(data.license_id);
    }
  });

  listener.on("license.deleted", async ({ data }) => {
    if (data.license_id) {
      await handleLicenseDeleted(data.license_id);
    }
  });

  return listener;
}
