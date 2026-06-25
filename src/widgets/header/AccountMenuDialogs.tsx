"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, SignOutConfirmDialog } from "@/shared/ui";
import { Label } from "@/shared/ui/shadcn/label";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";
import { BuyCreditsModal } from "@/widgets/editor/ui/BuyCreditsModal";
import { PlusPlanAlreadyActiveDialog } from "@/widgets/page-home/ui/PlusPlanAlreadyActiveDialog";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

type AccountMenuDialogsProps = {
  buyCreditsOpen: boolean;
  hasPlusPlan: boolean;
  logoutOpen: boolean;
  plusAlreadyActiveOpen: boolean;
  projectsPlusUpgradeOpen: boolean;
  settingsDescription: string;
  settingsOpen: boolean;
  settingsThemeLabel: string;
  settingsTitle: string;
  switchToDarkThemeLabel: string;
  switchToLightThemeLabel: string;
  onBuyCreditsOpenChange: (open: boolean) => void;
  onConfirmLogout: () => void;
  onLogoutOpenChange: (open: boolean) => void;
  onOpenBuyCredits: () => void;
  onPlusAlreadyActiveOpenChange: (open: boolean) => void;
  onProjectsPlusUpgradeOpenChange: (open: boolean) => void;
  onSettingsOpenChange: (open: boolean) => void;
};

export const AccountMenuDialogs = ({
  buyCreditsOpen,
  hasPlusPlan,
  logoutOpen,
  onBuyCreditsOpenChange,
  onConfirmLogout,
  onLogoutOpenChange,
  onOpenBuyCredits,
  onPlusAlreadyActiveOpenChange,
  onProjectsPlusUpgradeOpenChange,
  onSettingsOpenChange,
  plusAlreadyActiveOpen,
  projectsPlusUpgradeOpen,
  settingsDescription,
  settingsOpen,
  settingsThemeLabel,
  settingsTitle,
  switchToDarkThemeLabel,
  switchToLightThemeLabel,
}: AccountMenuDialogsProps) => {
  return (
    <>
      {hasPlusPlan ? <BuyCreditsModal onOpenChange={onBuyCreditsOpenChange} open={buyCreditsOpen} /> : null}

      <PlusPlanAlreadyActiveDialog
        onBuyCredits={onOpenBuyCredits}
        onOpenChange={onPlusAlreadyActiveOpenChange}
        open={plusAlreadyActiveOpen}
      />

      <ProjectsPlusUpgradeDialog onOpenChange={onProjectsPlusUpgradeOpenChange} open={projectsPlusUpgradeOpen} />

      <Dialog onOpenChange={onSettingsOpenChange} open={settingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{settingsTitle}</DialogTitle>
            <DialogDescription className="sr-only">{settingsDescription}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-1">
            <Label className="text-xs text-muted-foreground">{settingsThemeLabel}</Label>
            <ThemeToggle
              switchToDarkThemeLabel={switchToDarkThemeLabel}
              switchToLightThemeLabel={switchToLightThemeLabel}
            />
          </div>
        </DialogContent>
      </Dialog>

      <SignOutConfirmDialog onConfirm={onConfirmLogout} onOpenChange={onLogoutOpenChange} open={logoutOpen} />
    </>
  );
};
