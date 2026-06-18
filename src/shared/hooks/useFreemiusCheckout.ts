"use client";

import { useCallback, useRef } from "react";
import { toast } from "sonner";

import { type BillingBaseline, useAuth } from "@/entities/user";
import { type FreemiusCheckoutOptions, type FreemiusClientConfig } from "@/shared/api/client";
import { CheckoutUnavailableError } from "@/shared/lib/checkout-errors";
import { createFreemiusCheckoutHandler } from "@/shared/lib/create-freemius-checkout-handler";
import { useLocale } from "@/shared/lib/i18n";
import { pollBillingAfterPurchase } from "@/shared/lib/poll-billing-after-purchase";

interface FreemiusOverlayCheckout {
  checkoutOptions: FreemiusCheckoutOptions;
  freemiusClient: FreemiusClientConfig;
}

interface OpenFreemiusCheckoutOptions {
  onComplete?: () => Promise<void> | void;
}

function resolveFreemiusClient(freemiusClient: FreemiusClientConfig): FreemiusClientConfig {
  const productId = freemiusClient.productId || process.env.NEXT_PUBLIC_FREEMIUS_PRODUCT_ID;
  const publicKey = freemiusClient.publicKey || process.env.NEXT_PUBLIC_FREEMIUS_PUBLIC_KEY;

  if (!productId || !publicKey) {
    throw new CheckoutUnavailableError("overlay credentials missing");
  }

  return { productId, publicKey };
}

export function useFreemiusCheckout() {
  const { t } = useLocale();
  const { session, syncBillingState } = useAuth();
  const stopPollingRef = useRef<(() => void) | null>(null);

  const openFreemiusCheckout = useCallback(
    async (overlay: FreemiusOverlayCheckout, options: OpenFreemiusCheckoutOptions = {}) => {
      const credentials = resolveFreemiusClient(overlay.freemiusClient);

      if (!session) {
        throw new CheckoutUnavailableError("session required");
      }

      stopPollingRef.current?.();

      const baseline: BillingBaseline = {
        userId: session.user.id,
        credits: session.user.credits,
        currentTier: session.user.subscriptionTier,
      };

      const handler = createFreemiusCheckoutHandler(overlay.checkoutOptions, credentials);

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
