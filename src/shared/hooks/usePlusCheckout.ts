import { useCallback, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { purchaseCheckout } from "@/shared/api";
import { useFreemiusCheckout } from "@/shared/hooks/useFreemiusCheckout";
import { toSubscriptionTier, userHasPlusPlan } from "@/shared/lib/billing-tier";
import {
  reportCheckoutFailure,
  resolveCheckoutFailureMessage,
  resolveCheckoutFailureToast,
} from "@/shared/lib/checkout-errors";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";

export type PlusCheckoutOutcome = "already_active" | "completed" | "failed" | "unauthenticated";

type UsePlusCheckoutOptions = {
  source?: string;
  /** Fires when Freemius overlay opens or mock checkout UI is ready to dismiss surrounding chrome. */
  onCheckoutUiReady?: () => void;
};

export function usePlusCheckout(options: UsePlusCheckoutOptions = {}) {
  const { source, onCheckoutUiReady } = options;
  const { locale, t } = useLocale();
  const { refreshProfile, getSessionSync, applyBillingSnapshot } = useAuth();
  const { openFreemiusCheckout } = useFreemiusCheckout();
  const [plusPending, setPlusPending] = useState(false);
  const [plusConfirmingPurchase, setPlusConfirmingPurchase] = useState(false);
  const plusCheckoutInProgress = plusPending || plusConfirmingPurchase;

  const runPlusCheckout = useCallback(async (): Promise<PlusCheckoutOutcome> => {
    if (!getSessionSync()) {
      toast.error(t("buyCreditsError"));

      return "unauthenticated" as const;
    }

    setPlusPending(true);
    trackUmamiEvent("checkout_start", { kind: "plus_plan", source });

    try {
      const result = await purchaseCheckout({ kind: "plus_plan" });

      if (result.status === "overlay") {
        trackUmamiEvent("checkout_overlay", { kind: "plus_plan", source });

        const checkoutResult = await openFreemiusCheckout(
          {
            checkoutOptions: result.checkoutOptions,
            freemiusClient: result.freemiusClient,
          },
          {
            showReturnToast: false,
            onOverlayOpen: () => {
              setPlusPending(false);
              onCheckoutUiReady?.();
            },
            onPurchaseStarted: () => {
              setPlusConfirmingPurchase(true);
            },
            onComplete: async () => {
              trackUmamiEvent("checkout_complete", { kind: "plus_plan", source });
              await refreshProfile();
            },
          },
        );

        if (checkoutResult.purchaseCompleted) {
          toast.success(t("buyCreditsThanksTitle"), { description: t("buyCreditsThanksDescription") });
        }

        return "completed" as const;
      }

      onCheckoutUiReady?.();
      trackUmamiEvent("checkout_complete", { kind: "plus_plan", source });
      applyBillingSnapshot({
        credits: result.credits,
        subscriptionTier: toSubscriptionTier(result.currentTier),
      });
      toast.success(t("buyCreditsThanksTitle"), { description: t("buyCreditsThanksDescription") });
      await refreshProfile();

      return "completed" as const;
    } catch (err) {
      trackUmamiEvent("checkout_failed", { kind: "plus_plan", source });
      reportCheckoutFailure(err, { kind: "plus_plan" });

      const description = resolveCheckoutFailureToast(err, { locale, t }).description;

      toast.error(resolveCheckoutFailureMessage(err, { locale, t }), { description });

      return "failed";
    } finally {
      setPlusPending(false);
      setPlusConfirmingPurchase(false);
    }
  }, [
    applyBillingSnapshot,
    getSessionSync,
    locale,
    onCheckoutUiReady,
    openFreemiusCheckout,
    refreshProfile,
    source,
    t,
  ]);

  const startPlusCheckout = useCallback(async (): Promise<PlusCheckoutOutcome> => {
    const activeSession = getSessionSync();

    if (!activeSession) {
      toast.error(t("buyCreditsError"));

      return "unauthenticated";
    }

    if (userHasPlusPlan(activeSession.user.subscriptionTier)) {
      return "already_active";
    }

    return runPlusCheckout();
  }, [getSessionSync, runPlusCheckout, t]);

  return {
    plusCheckoutInProgress,
    startPlusCheckout,
  };
}
