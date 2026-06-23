"use client";

import { Coins, Loader2, Sparkles } from "lucide-react";

import { DropdownMenuItem } from "@/shared/ui/shadcn/dropdown-menu";

type AccountBillingMenuItemProps = {
  buyCreditsLabel: string;
  className: string;
  disabled: boolean;
  getPlusPlanLabel: string;
  hasPlusPlan: boolean;
  plusCheckoutInProgress: boolean;
  onSelect: (event: Event) => void;
};

const AccountBillingMenuIcon = ({
  hasPlusPlan,
  plusCheckoutInProgress,
}: Pick<AccountBillingMenuItemProps, "hasPlusPlan" | "plusCheckoutInProgress">) => {
  if (!hasPlusPlan && plusCheckoutInProgress) {
    return <Loader2 className="animate-spin" />;
  }

  if (hasPlusPlan) {
    return <Coins />;
  }

  return <Sparkles />;
};

export const AccountBillingMenuItem = ({
  buyCreditsLabel,
  className,
  disabled,
  getPlusPlanLabel,
  hasPlusPlan,
  onSelect,
  plusCheckoutInProgress,
}: AccountBillingMenuItemProps) => {
  return (
    <DropdownMenuItem className={className} disabled={disabled} onSelect={onSelect}>
      <AccountBillingMenuIcon hasPlusPlan={hasPlusPlan} plusCheckoutInProgress={plusCheckoutInProgress} />
      {hasPlusPlan ? buyCreditsLabel : getPlusPlanLabel}
    </DropdownMenuItem>
  );
};
