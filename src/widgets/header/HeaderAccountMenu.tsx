"use client";

import { FolderOpen, Loader2, LogOut, Plus, Settings } from "lucide-react";
import { useCallback, useState } from "react";

import { useAuth } from "@/entities/user";
import { usePlusCheckout } from "@/shared/hooks/usePlusCheckout";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/shadcn/dropdown-menu";
import { UserAvatar } from "@/shared/ui/UserAvatar";

import { AccountBillingMenuItem } from "./AccountBillingMenuItem";
import { AccountMenuDialogs } from "./AccountMenuDialogs";
import { AccountMenuUserLabel } from "./AccountMenuUserLabel";
import { APP_DROPDOWN_PANEL_CLASS, APP_DROPDOWN_SEPARATOR_CLASS } from "./app-dropdown-styles";
import {
  getAccountMenuContentOffset,
  getAccountMenuItemClass,
  getAccountMenuPlacementStyles,
  useAccountMenuOpenChangeHandler,
} from "./header-account-menu-placement";
import { ACCOUNT_MENU_PLACEMENT_DEFAULTS, type HeaderAccountMenuProps } from "./header-account-menu-types";
import { MARKETING_DROPDOWN_PANEL_CLASS, MARKETING_DROPDOWN_SEPARATOR_CLASS } from "./marketing-dropdown-styles";
import { useHeaderAccountMenuActions } from "./useHeaderAccountMenuActions";

export const HeaderAccountMenu = ({
  user,
  onLogout,
  placement = "header",
  menuAlign: menuAlignProp,
  menuSide: menuSideProp,
}: HeaderAccountMenuProps) => {
  const placementDefaults = ACCOUNT_MENU_PLACEMENT_DEFAULTS[placement];
  const menuAlign = menuAlignProp ?? placementDefaults.menuAlign;
  const menuSide = menuSideProp ?? placementDefaults.menuSide;
  const analyticsSource = placementDefaults.analyticsSource;
  const { t, locale } = useLocale();
  const { refreshProfile } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [buyCreditsOpen, setBuyCreditsOpen] = useState(false);
  const [plusAlreadyActiveOpen, setPlusAlreadyActiveOpen] = useState(false);
  const [projectsPlusUpgradeOpen, setProjectsPlusUpgradeOpen] = useState(false);
  const [createPending, setCreatePending] = useState(false);
  const hasPlusPlan = userHasPlusPlan(user.subscriptionTier);
  const { avatarClassName, avatarSize, triggerClassName } = getAccountMenuPlacementStyles(placement);
  const { collisionPadding, sideOffset } = getAccountMenuContentOffset(menuSide);
  const isMarketingMenu = placement === "header";
  const menuPanelClass = isMarketingMenu ? MARKETING_DROPDOWN_PANEL_CLASS : APP_DROPDOWN_PANEL_CLASS;
  const menuSeparatorClass = isMarketingMenu ? MARKETING_DROPDOWN_SEPARATOR_CLASS : APP_DROPDOWN_SEPARATOR_CLASS;
  const menuItemClass = getAccountMenuItemClass(placement);

  const closeAccountMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  const { startPlusCheckout, plusCheckoutInProgress } = usePlusCheckout({
    source: analyticsSource,
    onCheckoutUiReady: closeAccountMenu,
  });

  const handleMenuOpenChange = useAccountMenuOpenChangeHandler({
    plusCheckoutInProgress,
    refreshProfile,
    setMenuOpen,
  });

  const displayName = user.displayName?.trim() || user.email;
  const secondaryEmail = user.displayName?.trim() ? user.email : null;

  const {
    handleBillingMenuSelect,
    handleCloseAutoFocus,
    handleConfirmLogout,
    handleCreateProjectSelect,
    handleOpenBuyCredits,
    handleOpenLogout,
    handleOpenProjects,
    handleOpenSettings,
  } = useHeaderAccountMenuActions({
    analyticsSource,
    closeAccountMenu,
    createPending,
    hasPlusPlan,
    onLogout,
    plusCheckoutInProgress,
    setBuyCreditsOpen,
    setCreatePending,
    setLogoutOpen,
    setPlusAlreadyActiveOpen,
    setProjectsPlusUpgradeOpen,
    setSettingsOpen,
    startPlusCheckout,
  });

  return (
    <>
      <DropdownMenu onOpenChange={handleMenuOpenChange} open={menuOpen}>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={`${t("homeAriaAccount")}: ${displayName}`}
            className={triggerClassName}
            data-umami-event="account_click"
            title={displayName}
            type="button"
          >
            <UserAvatar className={avatarClassName} size={avatarSize} user={user} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={menuAlign}
          className={cn(menuPanelClass, "flex w-64 min-w-[240px] flex-col gap-0.5 ring-0")}
          collisionPadding={collisionPadding}
          onCloseAutoFocus={handleCloseAutoFocus}
          side={menuSide}
          sideOffset={sideOffset}
        >
          <AccountMenuUserLabel
            copyEmailLabel={t("accountMenuCopyEmail")}
            creditsLabel={t("accountMenuCredits").replace("{count}", user.credits.toLocaleString(locale))}
            displayName={displayName}
            key={menuOpen ? "open" : "closed"}
            planLabel={t("plan")}
            secondaryEmail={secondaryEmail}
            subscriptionTier={user.subscriptionTier}
            variant={isMarketingMenu ? "marketing" : "app"}
          />
          <DropdownMenuSeparator className={menuSeparatorClass} />
          <DropdownMenuItem className={menuItemClass} disabled={createPending} onSelect={handleCreateProjectSelect}>
            {createPending ? <Loader2 className="animate-spin" /> : <Plus />}
            {t("accountMenuCreateProject")}
          </DropdownMenuItem>
          <DropdownMenuItem className={menuItemClass} onSelect={handleOpenProjects}>
            <FolderOpen />
            {t("accountMenuOpenProjects")}
          </DropdownMenuItem>
          <AccountBillingMenuItem
            buyCreditsLabel={t("accountMenuBuyCredits")}
            className={menuItemClass}
            disabled={createPending || (!hasPlusPlan && plusCheckoutInProgress)}
            getPlusPlanLabel={t("accountMenuGetPlusPlan")}
            hasPlusPlan={hasPlusPlan}
            onSelect={handleBillingMenuSelect}
            plusCheckoutInProgress={plusCheckoutInProgress}
          />
          <DropdownMenuItem className={menuItemClass} onSelect={handleOpenSettings}>
            <Settings />
            {t("userSettings")}
          </DropdownMenuItem>
          <DropdownMenuSeparator className={menuSeparatorClass} />
          <DropdownMenuItem
            className={cn(
              menuItemClass,
              "text-destructive focus:bg-destructive/10 focus:text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive hover:bg-destructive/10 [&_svg]:text-destructive",
            )}
            onSelect={handleOpenLogout}
            variant="destructive"
          >
            <LogOut />
            {t("signOut")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AccountMenuDialogs
        buyCreditsOpen={buyCreditsOpen}
        hasPlusPlan={hasPlusPlan}
        logoutOpen={logoutOpen}
        onBuyCreditsOpenChange={setBuyCreditsOpen}
        onConfirmLogout={handleConfirmLogout}
        onLogoutOpenChange={setLogoutOpen}
        onOpenBuyCredits={handleOpenBuyCredits}
        onPlusAlreadyActiveOpenChange={setPlusAlreadyActiveOpen}
        onProjectsPlusUpgradeOpenChange={setProjectsPlusUpgradeOpen}
        onSettingsOpenChange={setSettingsOpen}
        plusAlreadyActiveOpen={plusAlreadyActiveOpen}
        projectsPlusUpgradeOpen={projectsPlusUpgradeOpen}
        settingsDescription={t("settingsDialogDescription")}
        settingsOpen={settingsOpen}
        settingsThemeLabel={t("settingsTheme")}
        settingsTitle={t("userSettings")}
        switchToDarkThemeLabel={t("switchToDarkTheme")}
        switchToLightThemeLabel={t("switchToLightTheme")}
      />
    </>
  );
};

export type { HeaderAccountMenuProps } from "./header-account-menu-types";
