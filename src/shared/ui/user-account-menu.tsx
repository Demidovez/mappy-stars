"use client";

import { Contact, LogOut, Settings, User } from "lucide-react";
import { useCallback, useState } from "react";

import { useLocale } from "../lib/i18n";
import { cn } from "../lib/utils";

import { Button } from "./shadcn/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./shadcn/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./shadcn/dropdown-menu";
import { Label } from "./shadcn/label";
import { ThemeToggle } from "./theme-toggle";

import type { ApiUser } from "../api/types";

interface UserAccountMenuProps {
  user: ApiUser;
  onLogout: () => void;
  menuSide?: "top" | "right" | "bottom" | "left";
  menuAlign?: "start" | "center" | "end";
}

export function UserAccountMenu({ user, onLogout, menuSide = "bottom", menuAlign = "end" }: UserAccountMenuProps) {
  const { t } = useLocale();
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const handleOpenProfile = useCallback(() => setProfileOpen(true), []);
  const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);
  const handleOpenLogout = useCallback(() => setLogoutOpen(true), []);
  const handleCancelLogout = useCallback(() => setLogoutOpen(false), []);

  const handleConfirmLogout = useCallback(() => {
    setLogoutOpen(false);
    onLogout();
  }, [onLogout]);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className={cn("size-9 shrink-0 rounded-full border border-border p-0")}
            aria-label={`${t("userMenuAriaLabel")}: ${user.displayName?.trim() || user.email}`}
          >
            <User className="size-4 shrink-0 stroke-[1.75]" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-48"
          side={menuSide}
          align={menuAlign}
          {...(menuSide === "right"
            ? { sideOffset: 18, collisionPadding: { bottom: 12, left: 12 } }
            : { collisionPadding: { bottom: 12 } })}
        >
          <DropdownMenuItem onSelect={handleOpenProfile}>
            <Contact />
            {t("userProfile")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleOpenSettings}>
            <Settings />
            {t("userSettings")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={handleOpenLogout}>
            <LogOut />
            {t("signOut")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("userProfile")}</DialogTitle>
            <DialogDescription>{t("dialogPlaceholderBody")}</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("userSettings")}</DialogTitle>
            <DialogDescription className="sr-only">{t("settingsDialogDescription")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-1">
            <Label className="text-xs text-muted-foreground">{t("settingsTheme")}</Label>
            <ThemeToggle
              switchToLightThemeLabel={t("switchToLightTheme")}
              switchToDarkThemeLabel={t("switchToDarkTheme")}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("signOutConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("signOutConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCancelLogout}>
              {t("cancel")}
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirmLogout}>
              {t("signOut")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
