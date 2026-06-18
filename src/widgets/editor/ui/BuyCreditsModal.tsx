import * as Sentry from "@sentry/nextjs";
import { Loader2Icon, MinusIcon, PlusIcon, SparklesIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { ApiRequestError, type CreditsPricing, getBillingState, purchaseCheckout } from "@/shared/api";
import { useFreemiusCheckout } from "@/shared/hooks/useFreemiusCheckout";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui";

interface BuyCreditsModalProps {
  open: boolean;
  /** When opened because a download was blocked by an empty balance. */
  insufficient?: boolean;
  onOpenChange: (open: boolean) => void;
}

const MAX_TOPUP_PACKS = 100;
const USER_FACING_CHECKOUT_STATUSES = new Set([400, 402, 409]);

function isCheckoutUnavailable(error: unknown): boolean {
  return error instanceof Error && error.name === "CheckoutUnavailableError";
}

function getCheckoutFailureDescription(error: unknown): string | undefined {
  if (error instanceof ApiRequestError && USER_FACING_CHECKOUT_STATUSES.has(error.status)) {
    return error.message;
  }

  return undefined;
}

function reportUnexpectedCheckoutFailure(error: unknown, kind: "credits_topup" | "plus_plan"): void {
  if (isCheckoutUnavailable(error)) {
    return;
  }

  if (error instanceof ApiRequestError && USER_FACING_CHECKOUT_STATUSES.has(error.status)) {
    return;
  }

  Sentry.captureException(error, {
    tags: { feature: "billing", surface: "client", kind },
  });
}

export const BuyCreditsModal = ({ open, onOpenChange, insufficient = false }: BuyCreditsModalProps) => {
  const { t } = useLocale();
  const { refreshProfile } = useAuth();
  const { openFreemiusCheckout } = useFreemiusCheckout();
  const [pricing, setPricing] = useState<CreditsPricing | null>(null);
  const [packs, setPacks] = useState(1);
  const [pending, setPending] = useState<"credits_topup" | "plus_plan" | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    trackUmamiEvent("buy_credits_open", { reason: insufficient ? "insufficient" : "manual" });

    let cancelled = false;

    void getBillingState()
      .then((state) => {
        if (!cancelled) {
          setPricing(state.pricing);
        }
      })
      .catch(() => {
        /* keep modal usable even if pricing fetch fails */
      });

    return () => {
      cancelled = true;
    };
  }, [insufficient, open]);

  const handleBuy = useCallback(
    async (kind: "credits_topup" | "plus_plan") => {
      setPending(kind);
      trackUmamiEvent("checkout_start", { kind, quantity: kind === "credits_topup" ? packs : undefined });

      try {
        const result = await purchaseCheckout({
          kind,
          quantity: kind === "credits_topup" ? packs : undefined,
        });

        if (result.status === "overlay") {
          trackUmamiEvent("checkout_overlay", { kind });
          onOpenChange(false);
          await openFreemiusCheckout(
            {
              checkoutOptions: result.checkoutOptions,
              freemiusClient: result.freemiusClient,
            },
            {
              onComplete: async () => {
                trackUmamiEvent("checkout_complete", { kind });
                await refreshProfile();
                onOpenChange(false);
              },
            },
          );

          return;
        }

        trackUmamiEvent("checkout_complete", { kind });
        toast.success(t("buyCreditsThanksTitle"), {
          description: t("buyCreditsThanksDescription"),
        });
        await refreshProfile();
        onOpenChange(false);
      } catch (checkoutError: unknown) {
        trackUmamiEvent("checkout_failed", { kind });
        reportUnexpectedCheckoutFailure(checkoutError, kind);

        toast.error(t("buyCreditsError"), { description: getCheckoutFailureDescription(checkoutError) });
      } finally {
        setPending(null);
      }
    },
    [openFreemiusCheckout, packs, refreshProfile, onOpenChange, t],
  );

  const handleBuyPlus = useCallback(() => void handleBuy("plus_plan"), [handleBuy]);
  const handleBuyTopup = useCallback(() => void handleBuy("credits_topup"), [handleBuy]);

  const decrementPacks = useCallback(() => {
    setPacks((value) => {
      const next = Math.max(1, value - 1);

      trackUmamiEvent("topup_quantity_change", { quantity: next });

      return next;
    });
  }, []);

  const incrementPacks = useCallback(() => {
    setPacks((value) => {
      const next = Math.min(MAX_TOPUP_PACKS, value + 1);

      trackUmamiEvent("topup_quantity_change", { quantity: next });

      return next;
    });
  }, []);

  const topupCredits = pricing ? pricing.topupCredits * packs : 0;
  const topupPrice = pricing ? pricing.topupUnitPriceUsd * packs : 0;
  const isBusy = pending !== null;

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("buyCreditsTitle")}</DialogTitle>
          <DialogDescription>
            {insufficient ? t("insufficientCreditsDescription") : t("buyCreditsDescription")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {/* Plus plan */}
          <div className="rounded-lg border border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-medium">
                  <SparklesIcon aria-hidden className="size-4 shrink-0 text-primary" />
                  {t("buyCreditsPlusName")}
                </div>
                <p className="text-sm text-muted-foreground">{t("buyCreditsPlusTagline")}</p>
                {pricing ? (
                  <p className="mt-1 text-sm">
                    {pricing.plusCredits.toLocaleString()} {t("credits")} · ${pricing.plusPriceUsd}
                  </p>
                ) : null}
              </div>
              <Button disabled={isBusy || !pricing} onClick={handleBuyPlus} type="button">
                {pending === "plus_plan" ? (
                  <Loader2Icon aria-hidden className="size-4 animate-spin" />
                ) : (
                  t("buyCreditsBuyPlus")
                )}
              </Button>
            </div>
          </div>

          {/* Credit top-up */}
          <div className="rounded-lg border border-border p-4">
            <div className="min-w-0">
              <div className="font-medium">{t("buyCreditsTopupName")}</div>
              <p className="text-sm text-muted-foreground">{t("buyCreditsTopupTagline")}</p>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  aria-label="-"
                  disabled={isBusy || packs <= 1}
                  onClick={decrementPacks}
                  size="icon"
                  type="button"
                  variant="outline"
                >
                  <MinusIcon aria-hidden className="size-4" />
                </Button>
                <span className="min-w-8 text-center tabular-nums">{packs}</span>
                <Button
                  aria-label="+"
                  disabled={isBusy || packs >= MAX_TOPUP_PACKS}
                  onClick={incrementPacks}
                  size="icon"
                  type="button"
                  variant="outline"
                >
                  <PlusIcon aria-hidden className="size-4" />
                </Button>
              </div>

              {pricing ? (
                <div className="text-right text-sm">
                  <div>
                    {topupCredits.toLocaleString()} {t("credits")}
                  </div>
                  <div className="text-muted-foreground">
                    {t("buyCreditsTotal")}: ${topupPrice}
                  </div>
                </div>
              ) : null}
            </div>

            <Button
              className="mt-3 w-full"
              disabled={isBusy || !pricing}
              onClick={handleBuyTopup}
              type="button"
              variant="outline"
            >
              {pending === "credits_topup" ? (
                <Loader2Icon aria-hidden className="size-4 animate-spin" />
              ) : (
                t("buyCreditsBuyTopup")
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
