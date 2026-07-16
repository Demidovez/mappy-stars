"use client";

import { ChevronDownIcon, DownloadIcon, ScrollIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { type EditorProject } from "@/entities/project";
import {
  type ExportFormat,
  getExportBaseCreditCost,
  getExportFormatAddon,
  projectUsesCanvasFrameNineSlice,
  projectUsesDividerCustomShape,
  projectUsesStarMapCustomFrame,
} from "@/shared/lib/export-credit-pricing";
import { applyTemplate } from "@/shared/lib/format-marketing-pricing";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  MenuItemCreditAddon,
} from "@/shared/ui";
import { CreditsIcon } from "@/shared/ui/CreditsIcon";
import {
  APP_DROPDOWN_ITEM_CLASS,
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
  APP_DROPDOWN_PANEL_CLASS,
} from "@/widgets/header/app-dropdown-styles";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { ExportCreditsBreakdownDialog } from "./ExportCreditsBreakdownDialog";
import { INSPECTOR_DROPDOWN_IDS } from "./ui/InspectorDropdownSessionProvider";
import { useInspectorDropdownSession } from "./ui/useInspectorDropdownSession";
import { useFreeReexportFormats } from "./useFreeReexportFormats";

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
  const freeReexportFormats = useFreeReexportFormats();

  const { onOpenChange: onExportMenuOpenChange, open: exportMenuOpen } = useInspectorDropdownSession(
    INSPECTOR_DROPDOWN_IDS.export,
  );

  const [exportCreditsInfoOpen, setExportCreditsInfoOpen] = useState(false);
  const posterSizePresetId = project.config.posterSizePresetId;

  const usesDividerCustomShape = useMemo(
    () => projectUsesDividerCustomShape(project.config.elements),
    [project.config.elements],
  );

  const usesCanvasFrameNineSlice = useMemo(
    () => projectUsesCanvasFrameNineSlice(project.config.elements),
    [project.config.elements],
  );

  const usesStarMapCustomFrame = useMemo(
    () => projectUsesStarMapCustomFrame(project.config.elements),
    [project.config.elements],
  );

  const exportBaseCreditCost = useMemo(
    () =>
      getExportBaseCreditCost(
        posterSizePresetId,
        usesDividerCustomShape,
        usesCanvasFrameNineSlice,
        usesStarMapCustomFrame,
      ),
    [posterSizePresetId, usesCanvasFrameNineSlice, usesDividerCustomShape, usesStarMapCustomFrame],
  );

  const exportCreditCostLabel = useMemo(
    () =>
      applyTemplate("{{count}} credits per export", {
        count: exportBaseCreditCost.toLocaleString(),
      }),
    [exportBaseCreditCost],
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
      // A free re-download of an already-paid, unchanged export shows no credit cost.
      const isFreeReexport = freeReexportFormats.includes(format);
      const formatAddon = isFreeReexport ? 0 : getExportFormatAddon(format);

      return (
        <DropdownMenuItem className={exportMenuItemClassName} disabled={isExporting} onSelect={onSelect}>
          <span className="flex w-full items-center justify-between gap-2">
            <span>{label}</span>
            {formatAddon > 0 ? <MenuItemCreditAddon amount={formatAddon} /> : null}
          </span>
        </DropdownMenuItem>
      );
    },
    [exportMenuItemClassName, freeReexportFormats, isExporting],
  );

  const handleSelectExportPng = useCallback(() => {
    onExportPng();
  }, [onExportPng]);

  const handleSelectExportPdf = useCallback(() => {
    onExportPdf();
  }, [onExportPdf]);

  const handleOpenExportCreditsInfo = useCallback(() => {
    setExportCreditsInfoOpen(true);
  }, []);

  return (
    <div
      className={cn("flex min-w-0 items-center gap-1.5", compact ? "shrink-0 justify-end" : "w-full justify-between")}
    >
      <Button
        aria-label="How export credits are calculated"
        className={cn("shrink-0 rounded-lg text-muted-foreground hover:text-foreground", compact ? "size-9" : "size-8")}
        onClick={handleOpenExportCreditsInfo}
        size="icon-sm"
        type="button"
        variant="ghost"
      >
        <ScrollIcon aria-hidden className="size-[18px]" />
      </Button>
      <DropdownMenu modal={false} onOpenChange={onExportMenuOpenChange} open={exportMenuOpen}>
        <DropdownMenuTrigger asChild>
          <PrimaryButton
            ariaLabel={exportCreditCostLabel}
            className={cn(
              "min-w-0! gap-1! font-normal!",
              compact ? "h-8! px-2! text-xs!" : "h-8! w-[220px]! px-3! text-sm!",
            )}
            disabled={isExporting}
            loading={isExporting}
            type="button"
          >
            <DownloadIcon aria-hidden className="size-3.5 shrink-0" />
            {!compact ? <span>Download</span> : null}
            <span className="inline-flex items-center tabular-nums">
              <span aria-hidden className="ml-1 mr-2 h-3.5 w-px shrink-0 bg-white/35 dark:bg-black/45" />
              <span className="inline-flex items-center gap-1">
                <CreditsIcon className="size-3 shrink-0" />
                <span>{exportBaseCreditCost.toLocaleString()}</span>
              </span>
            </span>
            <ChevronDownIcon aria-hidden className="size-3.5 shrink-0 opacity-80" />
          </PrimaryButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className={cn(APP_DROPDOWN_PANEL_CLASS, "flex min-w-48 flex-col gap-0.5 ring-0")}
          sideOffset={8}
        >
          {renderExportMenuItem(
            "png",
            freeReexportFormats.includes("png") ? "Re-download PNG" : "Download PNG",
            handleSelectExportPng,
          )}
          {renderExportMenuItem(
            "pdf",
            freeReexportFormats.includes("pdf") ? "Re-download PDF" : "Download PDF",
            handleSelectExportPdf,
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ExportCreditsBreakdownDialog
        onOpenChange={setExportCreditsInfoOpen}
        open={exportCreditsInfoOpen}
        posterSizePresetId={posterSizePresetId}
        usesCanvasFrameNineSlice={usesCanvasFrameNineSlice}
        usesDividerCustomShape={usesDividerCustomShape}
        usesStarMapCustomFrame={usesStarMapCustomFrame}
      />
    </div>
  );
};
