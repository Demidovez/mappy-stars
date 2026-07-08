"use client";

import { Loader2Icon, LogIn, MessageCircle } from "lucide-react";
import { useCallback, useState } from "react";

import { type ApiUser } from "@/shared/api";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";
import { useAuthModal } from "@/widgets/auth-modal";
import { ContactSupportDialog } from "@/widgets/contact-support";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

import { InspectorCreditsBalance } from "./InspectorCreditsBalance";

const INSPECTOR_FOOTER_PLAN_BUTTON_CLASS = "h-8 shrink-0 rounded-full px-3 text-sm font-semibold active:translate-y-0";

const INSPECTOR_FOOTER_UPGRADE_BUTTON_CLASS =
  "border-0 bg-[#f9e6d0] text-xs text-[#00373e] hover:bg-[#f3dfcb] dark:bg-[#f9e6d0] dark:text-[#00373e] dark:hover:bg-[#f3dfcb]";

const INSPECTOR_FOOTER_LEFT_TRANSITION_CLASS =
  "transition-opacity duration-1000 ease-in-out motion-reduce:transition-none";

type InspectorFooterProps = {
  isAuthenticated: boolean;
  saveFooterPending: boolean;
  user: ApiUser | null;
  onBuyCredits: () => void;
};

export const InspectorFooter = ({ isAuthenticated, onBuyCredits, saveFooterPending, user }: InspectorFooterProps) => {
  const [supportOpen, setSupportOpen] = useState(false);
  const [plusUpgradeOpen, setPlusUpgradeOpen] = useState(false);
  const { openAuthModal } = useAuthModal();

  const handleSupportOpen = useCallback(() => {
    setSupportOpen(true);
  }, []);

  const handleSignInClick = useCallback(() => {
    trackUmamiEvent("auth_cta_click", { placement: "inspector_footer" });
    openAuthModal();
  }, [openAuthModal]);

  const handleOurProductsClick = useCallback(() => {
    trackUmamiEvent("nav_marketing_site", { source: "inspector_footer" });
  }, []);

  const handleUpgradeClick = useCallback(() => {
    trackUmamiEvent("plus_upgrade_prompt", { source: "inspector_footer" });
    setPlusUpgradeOpen(true);
  }, []);

  const showGuestAuthRow = !isAuthenticated;
  const showCreditsRow = isAuthenticated && user !== null;
  const showUpgradeCta = showCreditsRow && !userHasPlusPlan(user.subscriptionTier);

  return (
    <>
      <div className={cn("flex w-full flex-col", showGuestAuthRow ? "gap-2" : "gap-0")}>
        {showGuestAuthRow ? (
          <div className="flex items-center justify-center gap-2">
            <p className="text-[11px] leading-tight text-muted-foreground">Sign in for full editor access</p>
            <Button
              className="h-7 shrink-0 rounded-full px-2.5 text-xs font-semibold"
              data-umami-event="auth_cta_click"
              data-umami-event-placement="inspector_footer"
              onClick={handleSignInClick}
              size="sm"
              type="button"
              variant="secondary"
            >
              <LogIn aria-hidden className="size-3" />
              Sign in
            </Button>
          </div>
        ) : null}

        <div className="flex w-full items-end justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex min-w-0 flex-col items-start gap-2">
            {showCreditsRow ? <InspectorCreditsBalance onBuyCredits={onBuyCredits} user={user} /> : null}

            <div className="grid shrink-0 [grid-template-areas:'stack']">
              <span
                className={cn(
                  "[grid-area:stack] flex h-8 items-center gap-2",
                  INSPECTOR_FOOTER_LEFT_TRANSITION_CLASS,
                  saveFooterPending ? "opacity-100" : "pointer-events-none opacity-0",
                )}
              >
                <span className="min-w-0 truncate">Saving…</span>
                <Loader2Icon
                  aria-hidden
                  className="size-3.5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
                />
              </span>
              <span
                className={cn(
                  "[grid-area:stack] flex h-8 items-center",
                  INSPECTOR_FOOTER_LEFT_TRANSITION_CLASS,
                  saveFooterPending ? "pointer-events-none opacity-0" : "opacity-100",
                )}
              >
                <Button
                  className="shrink-0 rounded-full px-3"
                  onClick={handleSupportOpen}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  <MessageCircle aria-hidden />
                  Help
                </Button>
              </span>
            </div>
          </div>

          {showUpgradeCta ? (
            <Button
              className={cn(INSPECTOR_FOOTER_PLAN_BUTTON_CLASS, INSPECTOR_FOOTER_UPGRADE_BUTTON_CLASS)}
              data-umami-event="plus_upgrade_prompt"
              data-umami-event-source="inspector_footer"
              onClick={handleUpgradeClick}
              size="sm"
              type="button"
            >
              Upgrade
            </Button>
          ) : (
            <Button
              asChild
              className={cn(
                INSPECTOR_FOOTER_PLAN_BUTTON_CLASS,
                "border-[#00373e] bg-transparent text-xs text-[#00373e] opacity-50 hover:bg-[#00373e]/7 hover:text-[#00373e] hover:opacity-100 dark:border-foreground/35 dark:text-foreground dark:opacity-90 dark:hover:bg-foreground/10 dark:hover:text-foreground dark:hover:opacity-100",
              )}
              size="sm"
              type="button"
              variant="outline"
            >
              <a
                data-umami-event="nav_marketing_site"
                href="https://shoomit.com"
                onClick={handleOurProductsClick}
                rel="noopener noreferrer"
                target="_blank"
              >
                Our Products
              </a>
            </Button>
          )}
        </div>
      </div>

      <ContactSupportDialog
        onOpenChange={setSupportOpen}
        open={supportOpen}
        origin="editor"
        showDescription={false}
        source="inspector_footer"
      />

      <ProjectsPlusUpgradeDialog
        onOpenChange={setPlusUpgradeOpen}
        open={plusUpgradeOpen}
        source="inspector_footer"
        variant="upgrade"
      />
    </>
  );
};
