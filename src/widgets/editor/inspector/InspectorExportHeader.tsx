"use client";

import { ChevronDownIcon, DownloadIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { type ApiUser } from "@/shared/api";
import { usePublicPricing } from "@/shared/hooks/usePublicPricing";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { applyTemplate } from "@/shared/lib/format-marketing-pricing";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/ui";
import { CreditsIcon } from "@/shared/ui/CreditsIcon";
import {
  APP_DROPDOWN_ITEM_CLASS,
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
  APP_DROPDOWN_PANEL_CLASS,
  APP_DROPDOWN_SEPARATOR_CLASS,
} from "@/widgets/header/app-dropdown-styles";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

type InspectorExportHeaderProps = {
  isExporting: boolean;
  user: ApiUser | null;
  compact?: boolean;
  onBuyCredits: () => void;
  onExportPdf: () => void;
  onExportPng: () => void;
};

export const InspectorExportHeader = ({
  compact = false,
  isExporting,
  user,
  onBuyCredits,
  onExportPdf,
  onExportPng,
}: InspectorExportHeaderProps) => {
  const { t } = useLocale();
  const pricing = usePublicPricing();
  const [creditsPlusUpgradeOpen, setCreditsPlusUpgradeOpen] = useState(false);
  const [exportPdfPlusUpgradeOpen, setExportPdfPlusUpgradeOpen] = useState(false);
  const hasPlusPlan = user !== null && userHasPlusPlan(user.subscriptionTier);
  const pdfExportLocked = user !== null && !hasPlusPlan;

  const exportCreditCostHeader = useMemo(
    () =>
      applyTemplate(t("exportCreditCost"), {
        count: pricing.exportCost.toLocaleString(),
      }),
    [pricing.exportCost, t],
  );

  const exportMenuItemClassName = useMemo(
    () =>
      cn(
        APP_DROPDOWN_ITEM_CLASS,
        "cursor-pointer outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50",
        APP_DROPDOWN_ITEM_INTERACTION_CLASS,
      ),
    [],
  );

  const handleBuyCreditsClick = useCallback(() => {
    if (user && !userHasPlusPlan(user.subscriptionTier)) {
      trackUmamiEvent("plus_upgrade_prompt", { source: "editor_credits_balance" });
      setCreditsPlusUpgradeOpen(true);

      return;
    }

    trackUmamiEvent("buy_credits_open", { reason: "balance_click" });
    onBuyCredits();
  }, [onBuyCredits, user]);

  const handleSelectExportPng = useCallback(() => {
    onExportPng();
  }, [onExportPng]);

  const handleSelectExportPdf = useCallback(() => {
    if (pdfExportLocked) {
      trackUmamiEvent("plus_upgrade_prompt", { source: "editor_export_pdf" });
      setExportPdfPlusUpgradeOpen(true);

      return;
    }

    onExportPdf();
  }, [onExportPdf, pdfExportLocked]);

  return (
    <>
      <div className={cn("flex min-w-0 items-center", compact ? "shrink-0 gap-0.5" : "w-full justify-between gap-2")}>
        {user ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                aria-label={t("creditsBalanceAria")}
                className={cn(
                  "min-w-0 shrink gap-1 rounded-[13px] tabular-nums",
                  compact ? "size-8 px-1.5" : "gap-1.5 px-3 ml-[-5px]",
                )}
                onClick={handleBuyCreditsClick}
                size="sm"
                type="button"
                variant="ghost"
              >
                <CreditsIcon className="size-4 shrink-0" />
                {!compact ? <span className="truncate tabular-nums">{user.credits.toLocaleString()}</span> : null}
              </Button>
            </TooltipTrigger>
            <TooltipContent className="max-w-46 rounded-xl leading-snug">{t("creditsTooltipLine1")}</TooltipContent>
          </Tooltip>
        ) : null}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <PrimaryButton
              ariaLabel={t("export")}
              className={cn("min-w-0! gap-1! font-normal!", compact ? "h-8! px-2! text-xs!" : "h-8! px-3! text-sm!")}
              disabled={isExporting}
              loading={isExporting}
              type="button"
            >
              <DownloadIcon aria-hidden className="size-3.5 shrink-0" />
              {!compact ? t("export") : null}
              <ChevronDownIcon aria-hidden className="size-3.5 shrink-0 opacity-80" />
            </PrimaryButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className={cn(APP_DROPDOWN_PANEL_CLASS, "flex min-w-48 flex-col gap-0.5 ring-0")}
            sideOffset={8}
          >
            <DropdownMenuLabel className="flex items-center gap-1 px-3 py-2 text-[11px] font-normal leading-tight tracking-[0.3px] text-muted-foreground">
              <CreditsIcon className="size-3 shrink-0" />
              {exportCreditCostHeader}
            </DropdownMenuLabel>
            <DropdownMenuSeparator className={APP_DROPDOWN_SEPARATOR_CLASS} />
            <DropdownMenuItem
              className={exportMenuItemClassName}
              disabled={isExporting}
              onSelect={handleSelectExportPng}
            >
              {t("exportPng")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={cn(exportMenuItemClassName, pdfExportLocked && "opacity-60")}
              disabled={isExporting}
              onSelect={handleSelectExportPdf}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span>{t("exportPdf")}</span>
                {pdfExportLocked ? (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Plus</span>
                ) : null}
              </span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ProjectsPlusUpgradeDialog
        onOpenChange={setCreditsPlusUpgradeOpen}
        open={creditsPlusUpgradeOpen}
        source="editor_credits_balance"
        variant="credits"
      />

      <ProjectsPlusUpgradeDialog
        onOpenChange={setExportPdfPlusUpgradeOpen}
        open={exportPdfPlusUpgradeOpen}
        source="editor_export_pdf"
        variant="upgrade"
      />
    </>
  );
};
