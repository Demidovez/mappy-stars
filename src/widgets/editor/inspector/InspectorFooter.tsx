"use client";

import { Loader2Icon, MessageCircle } from "lucide-react";
import { useCallback, useState } from "react";

import { type ApiUser } from "@/shared/api";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";
import { ContactSupportDialog } from "@/widgets/contact-support";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

import { InspectorCreditsBalance } from "./InspectorCreditsBalance";

const INSPECTOR_FOOTER_PLAN_BUTTON_CLASS = "h-8 shrink-0 rounded-full px-3 text-sm font-semibold active:translate-y-0";

const INSPECTOR_FOOTER_LEFT_TRANSITION_CLASS =
  "transition-opacity duration-1000 ease-in-out motion-reduce:transition-none";

type InspectorFooterProps = {
  saveFooterPending: boolean;
  user: ApiUser | null;
  onBuyCredits: () => void;
};

export const InspectorFooter = ({ onBuyCredits, saveFooterPending, user }: InspectorFooterProps) => {
  const { t } = useLocale();
  const [supportOpen, setSupportOpen] = useState(false);
  const [plusUpgradeOpen, setPlusUpgradeOpen] = useState(false);
  const hasPlusPlan = user !== null && userHasPlusPlan(user.subscriptionTier);

  const handleSupportOpen = useCallback(() => {
    setSupportOpen(true);
  }, []);

  const handleUpgradeOpen = useCallback(() => {
    trackUmamiEvent("plus_upgrade_prompt", { source: "inspector_footer" });
    setPlusUpgradeOpen(true);
  }, []);

  const handleOurProductsClick = useCallback(() => {
    trackUmamiEvent("nav_marketing_site", { source: "inspector_footer" });
  }, []);

  return (
    <>
      <div className="flex w-full flex-col gap-2 text-xs text-muted-foreground">
        {user ? (
          <div className="flex h-8 w-full items-center justify-between gap-2">
            <InspectorCreditsBalance onBuyCredits={onBuyCredits} user={user} />
          </div>
        ) : null}

        <div className="flex h-8 w-full items-center justify-between gap-2">
          {user ? (
            <div className="grid shrink-0 [grid-template-areas:'stack']">
              <span
                className={cn(
                  "[grid-area:stack] flex h-8 items-center gap-2",
                  INSPECTOR_FOOTER_LEFT_TRANSITION_CLASS,
                  saveFooterPending ? "opacity-100" : "pointer-events-none opacity-0",
                )}
              >
                <span className="min-w-0 truncate">{t("statusSaving")}</span>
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
                  {t("inspectorContactSupport")}
                </Button>
              </span>
            </div>
          ) : null}
          {user ? (
            hasPlusPlan ? (
              <Button
                asChild
                className={cn(
                  INSPECTOR_FOOTER_PLAN_BUTTON_CLASS,
                  "border-[#00373e] bg-transparent text-xs text-[#00373e] opacity-50 hover:bg-[#00373e]/10 hover:text-[#00373e] hover:opacity-100",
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
                  {t("inspectorFooterOurProducts")}
                </a>
              </Button>
            ) : (
              <Button
                className={cn(
                  INSPECTOR_FOOTER_PLAN_BUTTON_CLASS,
                  "border-[#f5a623] bg-transparent text-[#f5a623] hover:bg-[#f5a623]/10 hover:text-[#e6951f]",
                )}
                onClick={handleUpgradeOpen}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("inspectorFooterUpgrade")}
              </Button>
            )
          ) : null}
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
