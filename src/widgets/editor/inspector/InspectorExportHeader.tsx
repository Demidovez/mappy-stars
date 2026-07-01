"use client";

import { ChevronDownIcon, DownloadIcon } from "lucide-react";
import { useCallback, useMemo } from "react";

import { type EditorProject } from "@/entities/project";
import { type ExportFormat, getExportBaseCreditCost, getExportFormatAddon } from "@/shared/lib/export-credit-pricing";
import { applyTemplate } from "@/shared/lib/format-marketing-pricing";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";
import { CreditsIcon } from "@/shared/ui/CreditsIcon";
import {
  APP_DROPDOWN_ITEM_CLASS,
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
  APP_DROPDOWN_PANEL_CLASS,
  APP_DROPDOWN_SEPARATOR_CLASS,
} from "@/widgets/header/app-dropdown-styles";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

type ExportMenuItemCreditAddonProps = {
  amount: number;
};

const ExportMenuItemCreditAddon = ({ amount }: ExportMenuItemCreditAddonProps) => {
  return (
    <span className="flex shrink-0 items-center gap-1 tabular-nums text-muted-foreground">
      <CreditsIcon className="size-3 shrink-0" />
      <span className="text-[11px] font-medium">{amount.toLocaleString()}</span>
    </span>
  );
};

type InspectorExportHeaderProps = {
  isExporting: boolean;
  project: EditorProject;
  compact?: boolean;
  onExportPdf: () => void;
  onExportPng: () => void;
};

export const InspectorExportHeader = ({
  compact = false,
  isExporting,
  project,
  onExportPdf,
  onExportPng,
}: InspectorExportHeaderProps) => {
  const { t } = useLocale();
  const posterSizePresetId = project.config.posterSizePresetId;

  const exportCreditCostHeader = useMemo(
    () =>
      applyTemplate(t("exportCreditCost"), {
        count: getExportBaseCreditCost(posterSizePresetId).toLocaleString(),
      }),
    [posterSizePresetId, t],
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

  const renderExportMenuItem = useCallback(
    (format: ExportFormat, label: string, onSelect: () => void) => {
      const formatAddon = getExportFormatAddon(format);

      return (
        <DropdownMenuItem className={exportMenuItemClassName} disabled={isExporting} onSelect={onSelect}>
          <span className="flex w-full items-center justify-between gap-2">
            <span>{label}</span>
            {formatAddon > 0 ? <ExportMenuItemCreditAddon amount={formatAddon} /> : null}
          </span>
        </DropdownMenuItem>
      );
    },
    [exportMenuItemClassName, isExporting],
  );

  const handleSelectExportPng = useCallback(() => {
    onExportPng();
  }, [onExportPng]);

  const handleSelectExportPdf = useCallback(() => {
    onExportPdf();
  }, [onExportPdf]);

  return (
    <div className={cn("flex min-w-0 items-center justify-end", compact ? "shrink-0" : "w-full")}>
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
          {renderExportMenuItem("png", t("exportPng"), handleSelectExportPng)}
          {renderExportMenuItem("pdf", t("exportPdf"), handleSelectExportPdf)}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
