import { ChevronDownIcon, DownloadIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { type EditorElement, type EditorProject } from "@/entities/project";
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

import { EditorSimpleBarScroll } from "../ui/EditorSimpleBarScroll";

import { InspectorCanvasSection } from "./InspectorCanvasSection";
import { InspectorMultiSelectionBlock } from "./InspectorMultiSelectionBlock";
import { InspectorSectionCard } from "./InspectorSectionCard";
import { InspectorSingleSelectionBlock } from "./InspectorSingleSelectionBlock";
import {
  type InspectorColorPickerSession,
  InspectorColorPickerSessionProvider,
} from "./ui/InspectorColorPickerSessionProvider";

interface InspectorPanelProps {
  isExporting: boolean;
  mapRingFrameEditor: null | { elementId: string; frameId: string };
  project: EditorProject;
  selectedElements: EditorElement[];
  user: ApiUser | null;
  onBuyCredits: () => void;
  onClearSelection: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onDuplicateLayer: (elementId: string) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  onMapRingFrameEditorChange: (next: null | { elementId: string; frameId: string }) => void;
  onOpenLayerRename: (payload: { draft: string; elementId: string }) => void;
  onPosterCanvasSizeChange: (posterWidth: number, posterHeight: number) => void;
  onProjectFieldChange: (
    field: keyof Pick<
      EditorProject,
      | "backgroundColor"
      | "posterBackgroundImageVisible"
      | "posterBackgroundObjectFit"
      | "posterBackgroundObjectPosition"
      | "posterBackgroundUserImageId"
      | "posterHeight"
      | "posterWidth"
    >,
    value: boolean | null | number | string,
  ) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  /** When any floating color picker closes; start persist / autosave countdown. */
  onColorPickerDismiss?: () => void;
  /** While any floating color picker is open; pause autosave timer resets from live drag. */
  onColorPickerOpen?: () => void;
}

export const InspectorPanel = ({
  project,
  selectedElements,
  user,
  onExportPng,
  onExportPdf,
  onBuyCredits,
  isExporting,
  onProjectFieldChange,
  onColorPickerOpen,
  onColorPickerDismiss,
  onPosterCanvasSizeChange,
  onElementChange,
  onConfigChange,
  mapRingFrameEditor,
  onMapRingFrameEditorChange,
  onDuplicateLayer,
  onRemoveLayer,
  onToggleLayerVisibility,
  onOpenLayerRename,
  onClearSelection,
}: InspectorPanelProps) => {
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

  const colorPickerSessionContextValue = useMemo((): InspectorColorPickerSession => {
    const next: InspectorColorPickerSession = {};

    if (onColorPickerOpen !== undefined) {
      next.onPickerOpen = onColorPickerOpen;
    }

    if (onColorPickerDismiss !== undefined) {
      next.onPickerDismiss = onColorPickerDismiss;
    }

    return next;
  }, [onColorPickerOpen, onColorPickerDismiss]);

  const primaryElement = selectedElements[0] ?? null;
  const multiCount = selectedElements.length;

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
    <InspectorColorPickerSessionProvider value={colorPickerSessionContextValue}>
      <div className={cn("pointer-events-none flex h-full min-h-0 flex-col gap-4 bg-transparent text-card-foreground")}>
        <InspectorSectionCard contentClassName="py-3">
          <div className="flex w-full min-w-0 items-center justify-between gap-2">
            {user ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    aria-label={t("creditsBalanceAria")}
                    className="min-w-0 shrink gap-1.5 rounded-[13px] px-3 tabular-nums ml-[-5px]"
                    onClick={handleBuyCreditsClick}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    <CreditsIcon className="size-4 shrink-0" />
                    <span className="truncate tabular-nums">{user.credits.toLocaleString()}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-46 rounded-xl leading-snug">{t("creditsTooltipLine1")}</TooltipContent>
              </Tooltip>
            ) : (
              <span />
            )}
            <div className="min-w-0 shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <PrimaryButton
                    ariaLabel={t("export")}
                    className="h-8! min-w-0! gap-1! px-3! text-sm! font-normal!"
                    disabled={isExporting}
                    loading={isExporting}
                    type="button"
                  >
                    <DownloadIcon aria-hidden className="size-3.5 shrink-0" />
                    {t("export")}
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
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Plus
                        </span>
                      ) : null}
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </InspectorSectionCard>

        <EditorSimpleBarScroll className="editor-simplebar--gutter pointer-events-auto">
          <div className="pointer-events-none flex w-full flex-col gap-4 pb-4">
            {multiCount === 0 ? (
              <InspectorCanvasSection
                onPosterCanvasSizeChange={onPosterCanvasSizeChange}
                onProjectFieldChange={onProjectFieldChange}
                project={project}
                user={user}
              />
            ) : multiCount === 1 && primaryElement !== null ? (
              <InspectorSingleSelectionBlock
                mapRingFrameEditor={mapRingFrameEditor}
                onClearSelection={onClearSelection}
                onConfigChange={onConfigChange}
                onDuplicateLayer={onDuplicateLayer}
                onElementChange={onElementChange}
                onMapRingFrameEditorChange={onMapRingFrameEditorChange}
                onOpenLayerRename={onOpenLayerRename}
                onRemoveLayer={onRemoveLayer}
                onToggleLayerVisibility={onToggleLayerVisibility}
                posterHeight={project.posterHeight}
                posterWidth={project.posterWidth}
                primaryElement={primaryElement}
                t={t}
                user={user}
              />
            ) : (
              <InspectorMultiSelectionBlock
                elements={selectedElements}
                onClearSelection={onClearSelection}
                onConfigChange={onConfigChange}
                onElementChange={onElementChange}
                posterHeight={project.posterHeight}
                posterWidth={project.posterWidth}
                t={t}
                user={user}
              />
            )}
          </div>
        </EditorSimpleBarScroll>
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
    </InspectorColorPickerSessionProvider>
  );
};
