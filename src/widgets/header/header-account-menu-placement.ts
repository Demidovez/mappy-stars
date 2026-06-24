"use client";

import { useCallback } from "react";

import { cn } from "@/shared/lib/utils";

import { APP_DROPDOWN_ITEM_CLASS, APP_DROPDOWN_ITEM_INTERACTION_CLASS } from "./app-dropdown-styles";
import { accountIconClass, workspaceRailAccountIconClass } from "./header-auth-constants";
import { MARKETING_DROPDOWN_ITEM_CLASS, MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS } from "./marketing-dropdown-styles";

import type { AccountMenuPlacement, HeaderAccountMenuProps } from "./header-account-menu-types";

const marketingAccountMenuItemClass = cn(
  MARKETING_DROPDOWN_ITEM_CLASS,
  "flex cursor-pointer items-center gap-2 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
);

const appAccountMenuItemClass = cn(
  APP_DROPDOWN_ITEM_CLASS,
  "flex cursor-pointer items-center gap-2 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
);

export const accountMenuItemClass = marketingAccountMenuItemClass;

export function getAccountMenuItemClass(placement: AccountMenuPlacement) {
  return placement === "header" ? marketingAccountMenuItemClass : appAccountMenuItemClass;
}

export function getAccountMenuPlacementStyles(placement: AccountMenuPlacement) {
  const isWorkspaceRail = placement === "workspace-rail";

  return {
    avatarClassName: isWorkspaceRail ? "size-7" : "size-10",
    avatarSize: isWorkspaceRail ? ("sm" as const) : ("md" as const),
    triggerClassName: isWorkspaceRail ? workspaceRailAccountIconClass : accountIconClass,
  };
}

export function getAccountMenuContentOffset(menuSide: NonNullable<HeaderAccountMenuProps["menuSide"]>) {
  const isRightSide = menuSide === "right";

  return {
    collisionPadding: isRightSide ? { bottom: 12, left: 12 } : { bottom: 12 },
    sideOffset: isRightSide ? 18 : 8,
  };
}

export function useAccountMenuOpenChangeHandler({
  plusCheckoutInProgress,
  refreshProfile,
  setMenuOpen,
}: {
  plusCheckoutInProgress: boolean;
  setMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  refreshProfile: () => Promise<void>;
}) {
  return useCallback(
    (open: boolean) => {
      if (!open && plusCheckoutInProgress) {
        return;
      }

      setMenuOpen(open);

      if (open) {
        void refreshProfile();
      }
    },
    [plusCheckoutInProgress, refreshProfile, setMenuOpen],
  );
}
