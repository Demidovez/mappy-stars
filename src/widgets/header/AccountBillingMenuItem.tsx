"use client";

import { DropdownMenuItem } from "@/shared/ui/shadcn/dropdown-menu";

import { AccountBillingMenuIcon } from "./AccountBillingMenuIcon";

type AccountBillingMenuItemProps = {
  buyCreditsLabel: string;
  className: string;
  disabled: boolean;
  getPlusPlanLabel: string;
  hasPlusPlan: boolean;
  plusCheckoutInProgress: boolean;
  onSelect: (event: Event) => void;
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
