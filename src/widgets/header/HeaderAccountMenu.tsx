"use client";

import { Coins, FolderOpen, Loader2, LogOut, Plus, Settings, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { ApiRequestError, createProject } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { trackUmamiEvent } from "@/shared/lib/umami";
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

      const description = err instanceof ApiRequestError ? err.message : undefined;

      toast.error(t("createProjectFailed"), { description });
    } finally {
      setCreatePending(false);
    }
  }, [createPending, createProject, router, t, trackUmamiEvent]);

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
          className="w-64"
          collisionPadding={{ bottom: 12 }}
          onCloseAutoFocus={handleCloseAutoFocus}
          side="bottom"
        >
          <DropdownMenuLabel className="flex flex-col gap-1.5 py-2 font-normal">
            <span className="truncate text-sm font-medium text-foreground">{displayName}</span>
            {secondaryEmail ? <span className="truncate text-xs text-muted-foreground">{secondaryEmail}</span> : null}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Badge
                className="h-auto border-border/60 bg-transparent px-1.5 py-0.5 text-[10px] font-normal leading-none text-muted-foreground"
                variant="outline"
              >
                {t("plan")}: {user.subscriptionTier}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {t("accountMenuCredits").replace("{count}", user.credits.toLocaleString(locale))}
              </span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={handleOpenProjects}>
            <FolderOpen />
            {t("accountMenuOpenProjects")}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={createPending} onSelect={handleCreateProjectSelect}>
            {createPending ? <Loader2 className="animate-spin" /> : <Plus />}
            {t("accountMenuCreateProject")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleOpenBuyCredits}>
            <Coins />
            {t("accountMenuBuyCredits")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleOpenSettings}>
            <Settings />
            {t("userSettings")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={handleOpenLogout} variant="destructive">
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
