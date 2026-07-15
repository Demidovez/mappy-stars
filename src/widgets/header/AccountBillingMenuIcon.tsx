"use client";

import { Loader2 } from "lucide-react";

import { CreditsIcon } from "@/shared/ui/CreditsIcon";
import { PlusPlanIcon } from "@/shared/ui/PlusPlanIcon";

type AccountBillingMenuIconProps = {
  hasPlusPlan: boolean;
  plusCheckoutInProgress: boolean;
};

export const AccountBillingMenuIcon = ({ hasPlusPlan, plusCheckoutInProgress }: AccountBillingMenuIconProps) => {
  if (!hasPlusPlan && plusCheckoutInProgress) {
    return <Loader2 className="animate-spin" />;
  }

  if (hasPlusPlan) {
    return <CreditsIcon />;
  }

  return <PlusPlanIcon className="ml-[-3px] mr-[-3px] size-[22px] shrink-0" />;
};
