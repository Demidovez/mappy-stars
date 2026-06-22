"use client";

import { Check, Coins, Copy, FolderOpen, Loader2, LogOut, Plus, Settings, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { createProject } from "@/shared/api";
import { usePlusCheckout } from "@/shared/hooks/usePlusCheckout";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import {
  Badge,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  SignOutConfirmDialog,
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
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { BuyCreditsModal } from "@/widgets/editor/ui/BuyCreditsModal";
import { PlusPlanAlreadyActiveDialog } from "@/widgets/page-home/ui/PlusPlanAlreadyActiveDialog";

import { accountIconClass } from "./header-auth-constants";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [buyCreditsOpen, setBuyCreditsOpen] = useState(false);
  const [plusAlreadyActiveOpen, setPlusAlreadyActiveOpen] = useState(false);
  const [createPending, setCreatePending] = useState(false);
  const hasPlusPlan = userHasPlusPlan(user.subscriptionTier);

  const closeAccountMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  const { startPlusCheckout, plusCheckoutInProgress } = usePlusCheckout({
    source: "header_account_menu",
    onCheckoutUiReady: closeAccountMenu,
  });

  const [emailCopied, setEmailCopied] = useState(false);
  const emailCopiedTimeoutRef = useRef<null | ReturnType<typeof setTimeout>>(null);
  const displayName = user.displayName?.trim() || user.email;
  const secondaryEmail = user.displayName?.trim() ? user.email : null;

  const handleMenuOpenChange = useCallback(
    (open: boolean) => {
      if (!open && plusCheckoutInProgress) {
        return;
      }

      setMenuOpen(open);

      if (!open) {
        setEmailCopied(false);

        if (emailCopiedTimeoutRef.current) {
          clearTimeout(emailCopiedTimeoutRef.current);
          emailCopiedTimeoutRef.current = null;
        }
      }

      if (open) {
        void refreshProfile();
      }
    },
    [plusCheckoutInProgress, refreshProfile],
  );

  useEffect(() => {
    return () => {
      if (emailCopiedTimeoutRef.current) {
        clearTimeout(emailCopiedTimeoutRef.current);
      }
    };
  }, []);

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

  const handleGetPlusPlanCheckout = useCallback(async () => {
    const outcome = await startPlusCheckout();

    if (outcome === "already_active") {
      closeAccountMenu();
      setPlusAlreadyActiveOpen(true);
    }
  }, [closeAccountMenu, startPlusCheckout]);

  const handleBillingMenuSelect = useCallback(
    (event: Event) => {
      if (hasPlusPlan) {
        closeAccountMenu();
        window.setTimeout(() => {
          setBuyCreditsOpen(true);
        }, 0);

        return;
      }

      event.preventDefault();

      if (plusCheckoutInProgress) {
        return;
      }

      trackUmamiEvent("pricing_plus_click", { source: "header_account_menu" });
      void handleGetPlusPlanCheckout();
    },
    [closeAccountMenu, handleGetPlusPlanCheckout, hasPlusPlan, plusCheckoutInProgress],
  );

  const handleOpenBuyCredits = useCallback(() => {
    window.setTimeout(() => {
      setBuyCreditsOpen(true);
    }, 0);
  }, []);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const handleOpenLogout = useCallback(() => {
    setLogoutOpen(true);
  }, []);

  const handleConfirmLogout = useCallback(() => {
    onLogout();
  }, [onLogout]);

  const handleCreateProjectSelect = useCallback(() => {
    void handleCreateProject();
  }, [handleCreateProject]);

  const handleCloseAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
  }, []);

  const handleCopyEmail = useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();

      if (!secondaryEmail) {
        return;
      }

      try {
        await navigator.clipboard.writeText(secondaryEmail);
        setEmailCopied(true);

        if (emailCopiedTimeoutRef.current) {
          clearTimeout(emailCopiedTimeoutRef.current);
        }

        emailCopiedTimeoutRef.current = setTimeout(() => {
          setEmailCopied(false);
          emailCopiedTimeoutRef.current = null;
        }, 2000);
      } catch {
        /* clipboard unavailable */
      }
    },
    [secondaryEmail],
  );

  const accountMenuItemClass = cn(
    MARKETING_DROPDOWN_ITEM_CLASS,
    "flex cursor-pointer items-center gap-2 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
  );

  return (
    <>
      <DropdownMenu onOpenChange={handleMenuOpenChange} open={menuOpen}>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={`${t("homeAriaAccount")}: ${displayName}`}
            className={accountIconClass}
            data-umami-event="account_click"
            title={displayName}
            type="button"
          >
            <UserAvatar className="size-10" size="md" user={user} />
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
          <DropdownMenuLabel className="rounded-[8px] px-3 py-2 font-normal text-[#00373e]">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="truncate text-base font-medium" title={displayName}>
                {displayName}
              </span>
              {secondaryEmail ? (
                <button
                  aria-label={t("accountMenuCopyEmail")}
                  className="flex min-w-0 w-full cursor-default items-center gap-1.5 rounded-md text-left text-xs text-[#00373e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00373e]/25"
                  onClick={handleCopyEmail}
                  title={secondaryEmail}
                  type="button"
                >
                  <span className="min-w-0 flex-1 truncate select-none">{secondaryEmail}</span>
                  <span className="relative inline-flex size-3.5 shrink-0 cursor-pointer items-center justify-center">
                    <Copy
                      aria-hidden
                      className={cn(
                        "absolute inset-0 size-3.5 text-[#00373e]/60 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
                        emailCopied ? "scale-75 opacity-0" : "scale-100 opacity-100",
                      )}
                      strokeWidth={2}
                    />
                    <Check
                      aria-hidden
                      className={cn(
                        "absolute inset-0 size-3.5 text-[#22c55e] transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
                        emailCopied ? "scale-100 opacity-100" : "scale-75 opacity-0",
                      )}
                      strokeWidth={2}
                    />
                  </span>
                </button>
              ) : null}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Badge className="h-auto border-0 bg-[#00373e] px-1.5 py-[3px] text-[10px] font-normal leading-none text-white">
                  {t("plan")}: {user.subscriptionTier}
                </Badge>
                <span className="text-xs text-[#00373e]/60">
                  {t("accountMenuCredits").replace("{count}", user.credits.toLocaleString(locale))}
                </span>
              </div>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className={MARKETING_DROPDOWN_SEPARATOR_CLASS} />
          <DropdownMenuItem
            className={accountMenuItemClass}
            disabled={createPending}
            onSelect={handleCreateProjectSelect}
          >
            {createPending ? <Loader2 className="animate-spin" /> : <Plus />}
            {t("accountMenuCreateProject")}
          </DropdownMenuItem>
          <DropdownMenuItem className={accountMenuItemClass} onSelect={handleOpenProjects}>
            <FolderOpen />
            {t("accountMenuOpenProjects")}
          </DropdownMenuItem>
          <DropdownMenuItem
            className={accountMenuItemClass}
            disabled={createPending || (!hasPlusPlan && plusCheckoutInProgress)}
            onSelect={handleBillingMenuSelect}
          >
            {!hasPlusPlan && plusCheckoutInProgress ? (
              <Loader2 className="animate-spin" />
            ) : hasPlusPlan ? (
              <Coins />
            ) : (
              <Sparkles />
            )}
            {hasPlusPlan ? t("accountMenuBuyCredits") : t("accountMenuGetPlusPlan")}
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

      {hasPlusPlan ? <BuyCreditsModal onOpenChange={setBuyCreditsOpen} open={buyCreditsOpen} /> : null}

      <PlusPlanAlreadyActiveDialog
        onBuyCredits={handleOpenBuyCredits}
        onOpenChange={setPlusAlreadyActiveOpen}
        open={plusAlreadyActiveOpen}
      />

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

      <SignOutConfirmDialog onConfirm={handleConfirmLogout} onOpenChange={setLogoutOpen} open={logoutOpen} />
    </>
  );
};
