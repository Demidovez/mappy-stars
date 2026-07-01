"use client";

import { useCallback, useState } from "react";

import { type ApiUser } from "@/shared/api";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui";
import { CreditsIcon } from "@/shared/ui/CreditsIcon";
import { ICON_BUTTON_ACTIVE_CLASS, ICON_BUTTON_HOVER_CLASS } from "@/shared/ui/dropdown-item-interaction";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

type InspectorCreditsBalanceProps = {
  user: ApiUser;
  className?: string;
  onBuyCredits: () => void;
};

export const InspectorCreditsBalance = ({ className, onBuyCredits, user }: InspectorCreditsBalanceProps) => {
  const { t } = useLocale();
  const [creditsPlusUpgradeOpen, setCreditsPlusUpgradeOpen] = useState(false);

  const handleBuyCreditsClick = useCallback(() => {
    if (!userHasPlusPlan(user.subscriptionTier)) {
      trackUmamiEvent("plus_upgrade_prompt", { source: "editor_credits_balance" });
      setCreditsPlusUpgradeOpen(true);

      return;
    }

    trackUmamiEvent("buy_credits_open", { reason: "balance_click" });
    onBuyCredits();
  }, [onBuyCredits, user.subscriptionTier]);

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            aria-label={t("creditsBalanceAria")}
            className={cn(
              ICON_BUTTON_HOVER_CLASS,
              "h-8 w-fit shrink-0 gap-1.5 rounded-full px-3 tabular-nums active:translate-y-0",
              ICON_BUTTON_ACTIVE_CLASS,
              className,
            )}
            onClick={handleBuyCreditsClick}
            size="sm"
            type="button"
            variant="ghost"
          >
            <CreditsIcon className="size-4 shrink-0" />
            <span className="truncate text-sm font-semibold tabular-nums text-foreground">
              {user.credits.toLocaleString()}
            </span>
          </Button>
        </TooltipTrigger>
        <TooltipContent className="max-w-46 rounded-xl leading-snug">{t("creditsTooltipLine1")}</TooltipContent>
      </Tooltip>

      <ProjectsPlusUpgradeDialog
        onOpenChange={setCreditsPlusUpgradeOpen}
        open={creditsPlusUpgradeOpen}
        source="editor_credits_balance"
        variant="credits"
      />
    </>
  );
};
