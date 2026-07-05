import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type CreditsPricing, purchaseCheckout, type TopupPricingOption } from "@/shared/api";
import { useBillingStateQuery } from "@/shared/hooks/useBillingStateQuery";
import { useCheckoutDialogLifecycle } from "@/shared/hooks/useCheckoutDialogLifecycle";
import { reportCheckoutFailure } from "@/shared/lib/checkout-errors";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { computeTopupPackSavings, resolveTopupOptions } from "./buy-credits-topup-pricing";

type UseBuyCreditsModalOptions = {
  open: boolean;
  insufficient?: boolean;
  onOpenChange: (open: boolean) => void;
};

export function useBuyCreditsModal({ open, onOpenChange, insufficient = false }: UseBuyCreditsModalOptions) {
  const {
    checkoutActive,
    checkoutInProgress,
    closeDialog,
    handleBackdropPointerDown,
    handleDialogOpenChange,
    handleEscapeKeyDown,
    handleInteractOutside,
    runCheckout,
  } = useCheckoutDialogLifecycle({ onOpenChange, open });

  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const prevOpenRef = useRef(open);
  const billingQuery = useBillingStateQuery(open);
  const pricing: CreditsPricing | null = billingQuery.data?.pricing ?? null;
  const topupOptions = useMemo(() => (pricing ? resolveTopupOptions(pricing) : []), [pricing]);
  const packSavings = useMemo(() => computeTopupPackSavings(topupOptions), [topupOptions]);
  const selectedTier: TopupPricingOption | undefined = topupOptions[selectedTierIndex] ?? topupOptions[0];

  useEffect(() => {
    const wasOpen = prevOpenRef.current;

    prevOpenRef.current = open;

    if (open) {
      if (!wasOpen) {
        trackUmamiEvent("buy_credits_open", { reason: insufficient ? "insufficient" : "manual" });
      }

      return;
    }

    if (wasOpen) {
      setSelectedTierIndex(0);
    }
  }, [insufficient, open]);

  const handleCancel = useCallback(() => {
    closeDialog();
  }, [closeDialog]);

  const handleTierSelect = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    const index = Number(event.currentTarget.dataset.tierIndex);

    if (!Number.isFinite(index)) {
      return;
    }

    const credits = Number(event.currentTarget.dataset.tierCredits);
    const pricingId = event.currentTarget.dataset.tierPricingId ?? "";

    setSelectedTierIndex(index);
    trackUmamiEvent("topup_tier_select", { credits, pricingId });
  }, []);

  const handleBuyTopup = useCallback(async () => {
    if (!selectedTier || checkoutInProgress) {
      return;
    }

    trackUmamiEvent("checkout_start", {
      credits: selectedTier.credits,
      kind: "credits_topup",
      pricingId: selectedTier.pricingId || undefined,
    });

    await runCheckout({
      purchase: () =>
        purchaseCheckout({
          kind: "credits_topup",
          ...(selectedTier.pricingId ? { pricingId: selectedTier.pricingId } : { quantity: 1 }),
        }),
      onOverlay: () => trackUmamiEvent("checkout_overlay", { kind: "credits_topup" }),
      onComplete: () => trackUmamiEvent("checkout_complete", { kind: "credits_topup" }),
      onFailure: (error) => {
        trackUmamiEvent("checkout_failed", { kind: "credits_topup" });
        reportCheckoutFailure(error, { kind: "credits_topup" });
      },
    });
  }, [checkoutInProgress, runCheckout, selectedTier]);

  const title = insufficient ? "Not enough credits" : "Get more credits";

  const description = insufficient
    ? "You don't have enough credits for downloads and extended features. Top up to continue."
    : "Credits are used for downloads and extended features.\nChoose a credit pack below.";

  return {
    checkoutActive,
    checkoutInProgress,
    description,
    handleBackdropPointerDown,
    handleBuyTopup,
    handleCancel,
    handleDialogOpenChange,
    handleEscapeKeyDown,
    handleInteractOutside,
    handleTierSelect,
    packSavings,
    pricing,
    selectedTier,
    selectedTierIndex,
    title,
    topupOptions,
  };
}
