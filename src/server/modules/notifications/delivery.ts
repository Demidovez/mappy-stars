/** Shared shape for any outbound delivery channel (Telegram, email). */
export type DeliveryResult = { error: "config" | "network"; ok: false } | { ok: true };

/**
 * Folds per-channel results into one outcome: delivered if ANY channel accepted it.
 * "config" is returned only when every channel is unconfigured; otherwise the failure
 * is transient and reported as "network".
 */
export function combineDelivery(...results: readonly DeliveryResult[]): DeliveryResult {
  if (results.some((result) => result.ok)) {
    return { ok: true };
  }

  const allUnconfigured = results.every((result) => !result.ok && result.error === "config");

  return { ok: false, error: allUnconfigured ? "config" : "network" };
}
