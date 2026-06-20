"use client";

import { Coins, FolderOpen, Loader2, LogOut, Plus, Settings, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { createProject } from "@/shared/api";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/shadcn/dropdown-menu";
import { Label } from "@/shared/ui/shadcn/label";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";
import { BuyCreditsModal } from "@/widgets/editor/ui/BuyCreditsModal";

import { accountIconClass, accountUserIconClass } from "./header-auth-constants";
import {
  MARKETING_DROPDOWN_ITEM_CLASS,
  MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
  MARKETING_DROPDOWN_PANEL_CLASS,
  MARKETING_DROPDOWN_SEPARATOR_CLASS,
} from "./marketing-dropdown-styles";

import type { ApiUser } from "@/shared/api/types";

type HeaderAccountMenuProps = {
  user: ApiUser;
  onLogout: () => void;
};

export const HeaderAccountMenu = ({ user, onLogout }: HeaderAccountMenuProps) => {
  const router = useRouter();
  const { t, locale } = useLocale();
  const { refreshProfile } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [buyCreditsOpen, setBuyCreditsOpen] = useState(false);
  const [createPending, setCreatePending] = useState(false);
  const displayName = user.displayName?.trim() || user.email;
  const secondaryEmail = user.displayName?.trim() ? user.email : null;

  const handleMenuOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        void refreshProfile();
      }
    },
    [refreshProfile],
  );

  const handleOpenProjects = useCallback(() => {
    router.push("/projects");
  }, [router]);

  const handleCreateProject = useCallback(async () => {
    if (createPending) {
      return;
    }

    trackUmamiEvent("create_project_click", { source: "header_account_menu" });
    setCreatePending(true);

    try {
      const project = await createProject();

      try {
        window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, project.id);
      } catch {
        // ignore quota / private mode
      }

      trackUmamiEvent("project_created", { mode: "auth" });
      router.push(`/projects/${project.id}`);
    } catch (err) {
      trackUmamiEvent("project_create_failed", { mode: "auth" });

      toast.error(resolveApiErrorMessage(err, { locale, t }, "createProjectFailed"), {
        description: resolveApiErrorDescription(err, { locale, t }, "createProjectFailed"),
      });
    } finally {
      setCreatePending(false);
    }
  }, [createPending, locale, router, t]);

  const handleOpenBuyCredits = useCallback(() => {
    setBuyCreditsOpen(true);
  }, []);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const handleOpenLogout = useCallback(() => {
    setLogoutOpen(true);
  }, []);

  const handleCancelLogout = useCallback(() => {
    setLogoutOpen(false);
  }, []);

  const handleConfirmLogout = useCallback(() => {
    setLogoutOpen(false);
    onLogout();
  }, [onLogout]);

  const handleCreateProjectSelect = useCallback(() => {
    void handleCreateProject();
  }, [handleCreateProject]);

  const handleCloseAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
  }, []);

  const accountMenuItemClass = cn(
    MARKETING_DROPDOWN_ITEM_CLASS,
    "flex cursor-pointer items-center gap-2 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
  );

  return (
    <>
      <DropdownMenu onOpenChange={handleMenuOpenChange}>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={`${t("homeAriaAccount")}: ${displayName}`}
            className={accountIconClass}
            data-umami-event="account_click"
            title={displayName}
            type="button"
          >
            <User aria-hidden className={accountUserIconClass} strokeWidth={1.75} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className={cn(
            MARKETING_DROPDOWN_PANEL_CLASS,
            "flex w-64 min-w-[240px] flex-col gap-0.5 text-[#00373e] ring-0",
          )}
          collisionPadding={{ bottom: 12 }}
          onCloseAutoFocus={handleCloseAutoFocus}
          side="bottom"
          sideOffset={8}
        >
          <DropdownMenuLabel className="flex flex-col gap-1.5 rounded-[8px] px-3 py-2 font-normal text-[#00373e]">
            <span className="truncate text-sm font-medium">{displayName}</span>
            {secondaryEmail ? <span className="truncate text-xs text-[#00373e]/60">{secondaryEmail}</span> : null}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Badge
                className="h-auto border-[#00373e]/20 bg-transparent px-1.5 py-0.5 text-[10px] font-normal leading-none text-[#00373e]/70"
                variant="outline"
              >
                {t("plan")}: {user.subscriptionTier}
              </Badge>
              <span className="text-xs text-[#00373e]/60">
                {t("accountMenuCredits").replace("{count}", user.credits.toLocaleString(locale))}
              </span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className={MARKETING_DROPDOWN_SEPARATOR_CLASS} />
          <DropdownMenuItem className={accountMenuItemClass} onSelect={handleOpenProjects}>
            <FolderOpen />
            {t("accountMenuOpenProjects")}
          </DropdownMenuItem>
          <DropdownMenuItem
            className={accountMenuItemClass}
            disabled={createPending}
            onSelect={handleCreateProjectSelect}
          >
            {createPending ? <Loader2 className="animate-spin" /> : <Plus />}
            {t("accountMenuCreateProject")}
          </DropdownMenuItem>
          <DropdownMenuItem className={accountMenuItemClass} onSelect={handleOpenBuyCredits}>
            <Coins />
            {t("accountMenuBuyCredits")}
          </DropdownMenuItem>
          <DropdownMenuItem className={accountMenuItemClass} onSelect={handleOpenSettings}>
            <Settings />
            {t("userSettings")}
          </DropdownMenuItem>
          <DropdownMenuSeparator className={MARKETING_DROPDOWN_SEPARATOR_CLASS} />
          <DropdownMenuItem
            className={cn(
              accountMenuItemClass,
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

      <BuyCreditsModal onOpenChange={setBuyCreditsOpen} open={buyCreditsOpen} />

      <Dialog onOpenChange={setSettingsOpen} open={settingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("userSettings")}</DialogTitle>
            <DialogDescription className="sr-only">{t("settingsDialogDescription")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-1">
            <Label className="text-xs text-muted-foreground">{t("settingsTheme")}</Label>
            <ThemeToggle
              switchToDarkThemeLabel={t("switchToDarkTheme")}
              switchToLightThemeLabel={t("switchToLightTheme")}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog onOpenChange={setLogoutOpen} open={logoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("signOutConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("signOutConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={handleCancelLogout} type="button" variant="outline">
              {t("cancel")}
            </Button>
            <Button onClick={handleConfirmLogout} type="button" variant="destructive">
              {t("signOut")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
