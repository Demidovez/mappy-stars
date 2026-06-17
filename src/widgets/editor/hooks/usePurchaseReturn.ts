import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { useLocale } from "@/shared/lib/i18n";

const POLL_INTERVAL_MS = 2000;
const POLL_ATTEMPTS = 8;

interface UsePurchaseReturnOptions {
  onCreditsUpdated?: () => Promise<void> | void;
}

/** After Gumroad redirect with ?purchase=success, show toast and poll profile for webhook fulfillment. */
export function usePurchaseReturn({ onCreditsUpdated }: UsePurchaseReturnOptions = {}): void {
  const { t } = useLocale();
  const handledRef = useRef(false);
  const onCreditsUpdatedRef = useRef(onCreditsUpdated);

  useEffect(() => {
    onCreditsUpdatedRef.current = onCreditsUpdated;
  }, [onCreditsUpdated]);

  useEffect(() => {
    if (handledRef.current || typeof window === "undefined") {
      return;
    }

    const params = new URLSearchParams(window.location.search);

    if (params.get("purchase") !== "success") {
      return;
    }

    handledRef.current = true;

    toast.success(t("purchaseReturnTitle"), {
      description: t("purchaseReturnDescription"),
    });

    const url = new URL(window.location.href);

    url.searchParams.delete("purchase");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);

    let attempts = 0;
    let timeoutId: number | undefined;

    const poll = async () => {
      attempts += 1;

      try {
        await onCreditsUpdatedRef.current?.();
      } catch {
        /* profile refresh is best-effort */
      }

      if (attempts < POLL_ATTEMPTS) {
        timeoutId = window.setTimeout(() => void poll(), POLL_INTERVAL_MS);
      }
    };

    void poll();

    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [t]);
}
