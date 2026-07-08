import { Coins } from "lucide-react";

import { type TopupPricingOption } from "@/shared/api";
import { applyTemplate, formatUsdPrice } from "@/shared/lib/format-marketing-pricing";
import { cn } from "@/shared/lib/utils";

import { tierButtonClass, tierIconWrapClass } from "./buy-credits-modal-constants";
import { type TopupPackSavings } from "./buy-credits-topup-pricing";

type BuyCreditsTierListProps = {
  checkoutInProgress: boolean;
  packSavings: Array<null | TopupPackSavings>;
  selectedTierIndex: number;
  topupOptions: TopupPricingOption[];
  onTierSelect: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

export const BuyCreditsTierList = ({
  checkoutInProgress,
  onTierSelect,
  packSavings,
  selectedTierIndex,
  topupOptions,
}: BuyCreditsTierListProps) => {
  return (
    <div className="flex flex-col gap-3">
      {topupOptions.map((option, index) => {
        const isSelected = index === selectedTierIndex;
        const savings = packSavings[index];

        return (
          <button
            className={cn(
              tierButtonClass,
              isSelected
                ? "bg-[#00373e] text-white app-dialog-dark:bg-white app-dialog-dark:text-[#00373e]"
                : "bg-[#00373e]/8 text-[#00373e] hover:bg-[#00373e]/12 dark:bg-foreground/10 dark:text-foreground dark:hover:bg-foreground/15",
            )}
            data-tier-credits={option.credits}
            data-tier-index={index}
            data-tier-pricing-id={option.pricingId}
            disabled={checkoutInProgress}
            key={option.pricingId || String(option.credits)}
            onClick={onTierSelect}
            type="button"
          >
            <span
              className={cn(
                tierIconWrapClass,
                isSelected
                  ? "bg-white/15 text-white app-dialog-dark:bg-[#00373e]/10 app-dialog-dark:text-[#00373e]"
                  : "bg-[#00373e]/7 text-[#00373e] dark:bg-foreground/10 dark:text-foreground",
              )}
            >
              <Coins aria-hidden className="size-5" strokeWidth={2} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[20px] font-semibold tabular-nums tracking-[0.3px]">
                {option.credits.toLocaleString("en-US")} credits
              </span>
              <span
                className={cn(
                  "text-[15px] tracking-[0.3px]",
                  isSelected
                    ? "text-white/80 app-dialog-dark:text-[#00373e]/70"
                    : "text-[#00373e]/70 dark:text-muted-foreground",
                )}
              >
                {formatUsdPrice(option.priceUsd)}
              </span>
            </span>
            {savings ? (
              <span
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold tracking-[0.2px]",
                  isSelected
                    ? "bg-white/15 text-white app-dialog-dark:bg-[#00373e]/10 app-dialog-dark:text-[#00373e]"
                    : "bg-[#00373e]/7 text-[#00373e]/80 dark:bg-foreground/10 dark:text-muted-foreground",
                )}
              >
                {applyTemplate("Save {{percent}}%", { percent: String(savings.percent) })}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
};
