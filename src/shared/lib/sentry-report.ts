import * as Sentry from "@sentry/nextjs";

import { ApiRequestError } from "@/shared/api/http-error";
import { isSentryEnabled } from "@/shared/config/sentry";

type DeliveryChannel = "telegram";
type DeliveryFailureKind = "config" | "network";
type FeatureName = "auth" | "billing" | "contact" | "editor" | "export";

const shouldReport = (): boolean => isSentryEnabled();

const isExpectedClientError = (error: unknown): boolean => {
  if (error instanceof ApiRequestError) {
    return error.status < 500;
  }

  return false;
};

export const reportDeliveryFailure = ({
  channel,
  kind,
}: {
  channel: DeliveryChannel;
  kind: DeliveryFailureKind;
}): void => {
  if (!shouldReport() || kind !== "network") {
    return;
  }

  Sentry.captureMessage(`Delivery failed: ${channel}`, {
    level: "error",
    tags: {
      channel,
      feature: "delivery",
      kind,
    },
  });
};

export const reportDeliveryMisconfigured = ({ feature }: { feature: FeatureName }): void => {
  if (!shouldReport()) {
    return;
  }

  Sentry.captureMessage(`Delivery misconfigured: ${feature}`, {
    level: "warning",
    tags: {
      feature,
      kind: "config",
    },
  });
};

export const reportUnexpectedError = (error: unknown, tags?: Record<string, string>): void => {
  if (!shouldReport() || isExpectedClientError(error)) {
    return;
  }

  Sentry.captureException(error, tags ? { tags } : undefined);
};
