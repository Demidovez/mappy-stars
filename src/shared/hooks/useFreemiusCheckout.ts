"use client";

import { useCallback, useRef } from "react";
import { toast } from "sonner";

import "@/shared/styles/hide-freemius-loader.css";

import { type BillingBaseline, useAuth } from "@/entities/user";
import { type FreemiusCheckoutOptions, type FreemiusClientConfig, syncBillingPurchase } from "@/shared/api/client";
import { toSubscriptionTier } from "@/shared/lib/billing-tier";
import { CheckoutUnavailableError } from "@/shared/lib/checkout-errors";
import { pollBillingAfterPurchase } from "@/shared/lib/poll-billing-after-purchase";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";

interface FreemiusOverlayCheckout {
  checkoutOptions: FreemiusCheckoutOptions;
  freemiusClient: FreemiusClientConfig;
}

export type FreemiusCheckoutResult = {
  purchaseCompleted: boolean;
};

interface OpenFreemiusCheckoutOptions {
  showReturnToast?: boolean;
  onComplete?: () => Promise<void> | void;
  onOverlayOpen?: () => void;
  /** Fires when Freemius reports payment, before server sync finishes. */
  onPurchaseStarted?: () => void;
}

type FreemiusCheckoutResponse = {
  purchase?: { license_id?: string };
  trial?: { license_id?: string };
};

function resolveFreemiusClient(freemiusClient: FreemiusClientConfig): FreemiusClientConfig {
  const productId = freemiusClient.productId || process.env.NEXT_PUBLIC_FREEMIUS_PRODUCT_ID;
  const publicKey = freemiusClient.publicKey || process.env.NEXT_PUBLIC_FREEMIUS_PUBLIC_KEY;

  if (!productId || !publicKey) {
    throw new CheckoutUnavailableError("overlay credentials missing");
  }

  return { productId, publicKey };
}

function resolveLicenseId(response: FreemiusCheckoutResponse): null | string {
  return response.purchase?.license_id ?? response.trial?.license_id ?? null;
}

const CHECKOUT_OVERLAY_OPEN_TIMEOUT_MS = 30_000;

export function useFreemiusCheckout() {
  const { getSessionSync, syncBillingState, applyBillingSnapshot } = useAuth();
  const stopPollingRef = useRef<(() => void) | null>(null);

  const syncLicensePurchase = useCallback(
    async (licenseId: string) => {
      const synced = await syncBillingPurchase(licenseId);

      applyBillingSnapshot({
        credits: synced.credits,
        subscriptionTier: toSubscriptionTier(synced.currentTier),
      });
    },
    [applyBillingSnapshot],
  );

  const openFreemiusCheckout = useCallback(
    async (
      overlay: FreemiusOverlayCheckout,
      options: OpenFreemiusCheckoutOptions = {},
    ): Promise<FreemiusCheckoutResult> => {
      const { showReturnToast = true } = options;
      const credentials = resolveFreemiusClient(overlay.freemiusClient);
      const session = getSessionSync();

      if (!session) {
        throw new CheckoutUnavailableError("session required");
      }

      stopPollingRef.current?.();

      const baseline: BillingBaseline = {
        userId: session.user.id,
        credits: session.user.credits,
        currentTier: session.user.subscriptionTier,
      };

      // Load the Freemius overlay builder (which pulls in the ~236KB @freemius/checkout
      // package) only when a checkout actually starts, keeping it out of the initial
      // landing/editor bundle.
      const { createFreemiusCheckoutHandler } = await import("@/shared/lib/create-freemius-checkout-handler");
      const handler = createFreemiusCheckoutHandler(overlay.checkoutOptions, credentials);

      const startBillingSync = () => {
        stopPollingRef.current = pollBillingAfterPurchase({
          baseline,
          onStart: () => {
            if (!showReturnToast) {
              return;
            }

            toast.success("Thanks for your purchase!", {
              description: "Your balance will update in a few seconds after payment is confirmed.",
            });
          },
          onCreditsUpdated: (currentBaseline) => syncBillingState(currentBaseline),
        });
      };

      return await new Promise<FreemiusCheckoutResult>((resolve, reject) => {
        let overlayOpened = false;
        let purchaseCompletedFired = false;
        let purchaseSettled = false;
        let overlayClosed = false;
        let settled = false;

        const settle = (result: FreemiusCheckoutResult) => {
          if (settled) {
            return;
          }

          settled = true;
          window.clearTimeout(openTimeoutId);
          resolve(result);
        };

        const fail = (error: unknown) => {
          if (settled) {
            return;
          }

          settled = true;
          window.clearTimeout(openTimeoutId);
          handler.destroy();

          if (error instanceof CheckoutUnavailableError) {
            reject(error);

            return;
          }

          reject(error instanceof Error ? error : new CheckoutUnavailableError());
        };

        const openTimeoutId = window.setTimeout(() => {
          if (!overlayOpened) {
            fail(new CheckoutUnavailableError("checkout overlay open timeout"));
          }
        }, CHECKOUT_OVERLAY_OPEN_TIMEOUT_MS);

        const trySettle = () => {
          if (!overlayClosed) {
            return;
          }

          if (!purchaseCompletedFired) {
            settle({ purchaseCompleted: false });

            return;
          }

          if (!purchaseSettled) {
            return;
          }

          settle({ purchaseCompleted: true });
        };

        const finishPurchase = async () => {
          purchaseSettled = true;
          startBillingSync();

          try {
            await options.onComplete?.();
          } finally {
            trySettle();
          }
        };

        const markOverlayOpened = () => {
          if (overlayOpened) {
            return;
          }

          overlayOpened = true;
          window.clearTimeout(openTimeoutId);
          options.onOverlayOpen?.();
        };

        void handler
          .open({
            purchaseCompleted: (response: FreemiusCheckoutResponse | null) => {
              purchaseCompletedFired = true;
              options.onPurchaseStarted?.();

              const licenseId = response ? resolveLicenseId(response) : null;

              if (!licenseId) {
                void finishPurchase();

                return;
              }

              void syncLicensePurchase(licenseId)
                .catch((error) => {
                  reportUnexpectedError(error, { feature: "billing", surface: "client", action: "sync_purchase" });
                })
                .finally(() => {
                  void finishPurchase();
                });
            },
            success: () => {
              if (!purchaseCompletedFired) {
                startBillingSync();
              }
            },
            afterOpen: markOverlayOpened,
            afterClose: () => {
              overlayClosed = true;
              trySettle();
            },
            cancel: () => {
              if (!overlayOpened) {
                settle({ purchaseCompleted: false });
              }
            },
          })
          .catch(fail);
      });
    },
    [getSessionSync, syncBillingState, syncLicensePurchase],
  );

  return { openFreemiusCheckout };
}
