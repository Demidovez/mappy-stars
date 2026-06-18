import { type BillingBaseline } from "@/entities/user/auth/auth-types";

const POLL_INTERVAL_MS = 2000;
const POLL_ATTEMPTS = 8;

interface PollBillingAfterPurchaseOptions {
  baseline: BillingBaseline;
  onCreditsUpdated: (baseline: BillingBaseline) => Promise<boolean | void>;
  onStart?: () => void;
}

/** Poll GET /billing/me until webhook fulfillment updates credits or tier. */
export function pollBillingAfterPurchase({
  baseline,
  onCreditsUpdated,
  onStart,
}: PollBillingAfterPurchaseOptions): () => void {
  onStart?.();

  let attempts = 0;
  let timeoutId: number | undefined;
  let cancelled = false;

  const poll = async () => {
    attempts += 1;

    let fulfilled = false;

    try {
      fulfilled = Boolean(await onCreditsUpdated(baseline));
    } catch {
      /* billing sync is best-effort */
    }

    if (cancelled) {
      return;
    }

    if (fulfilled || attempts >= POLL_ATTEMPTS) {
      return;
    }

    timeoutId = window.setTimeout(() => void poll(), POLL_INTERVAL_MS);
  };

  void poll();

  return () => {
    cancelled = true;

    if (timeoutId !== undefined) {
      window.clearTimeout(timeoutId);
    }
  };
}
