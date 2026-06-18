import * as Sentry from "@sentry/nextjs";

type DeliveryChannel = "resend" | "telegram";
type DeliveryFailureKind = "config" | "network";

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
  Sentry.captureException(error, tags ? { tags } : undefined);
}
