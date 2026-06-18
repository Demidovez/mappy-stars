"use client";

import { useCallback, useRef } from "react";
import { toast } from "sonner";

import { type BillingBaseline, useAuth } from "@/entities/user";
import { type FreemiusCheckoutOptions } from "@/shared/api/client";
import { createFreemiusCheckoutHandler } from "@/shared/lib/create-freemius-checkout-handler";
import { useLocale } from "@/shared/lib/i18n";
import { pollBillingAfterPurchase } from "@/shared/lib/poll-billing-after-purchase";

const PRODUCT_ID = process.env.NEXT_PUBLIC_FREEMIUS_PRODUCT_ID;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_FREEMIUS_PUBLIC_KEY;

interface OpenFreemiusCheckoutOptions {
  onComplete?: () => Promise<void> | void;
}

export function useFreemiusCheckout() {
  const { t } = useLocale();
  const { session, syncBillingState } = useAuth();
  const stopPollingRef = useRef<(() => void) | null>(null);

  const openFreemiusCheckout = useCallback(
    async (payload: FreemiusCheckoutOptions, options: OpenFreemiusCheckoutOptions = {}) => {
      if (!PRODUCT_ID || !PUBLIC_KEY) {
        throw new Error("Freemius checkout is not configured");
      }

      if (!session) {
        throw new Error("Sign in required");
      }

      stopPollingRef.current?.();

      const baseline: BillingBaseline = {
        userId: session.user.id,
        credits: session.user.credits,
        currentTier: session.user.subscriptionTier,
      };

      const handler = createFreemiusCheckoutHandler(payload, {
        productId: PRODUCT_ID,
        publicKey: PUBLIC_KEY,
      });

      await handler.open({
        success: () => {
          stopPollingRef.current = pollBillingAfterPurchase({
            baseline,
            onStart: () => {
              toast.success(t("purchaseReturnTitle"), {
                description: t("purchaseReturnDescription"),
              });
            },
            onCreditsUpdated: (currentBaseline) => syncBillingState(currentBaseline),
          });

          void options.onComplete?.();
        },
      });
    },
    [session, syncBillingState, t],
  );

  return { openFreemiusCheckout };
}
