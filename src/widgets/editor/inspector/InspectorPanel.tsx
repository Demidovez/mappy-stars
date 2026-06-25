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
  DropdownMenuTrigger,
  ScrollArea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/ui";
import { CreditsIcon } from "@/shared/ui/CreditsIcon";
import {
  APP_DROPDOWN_ITEM_CLASS,
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
  APP_DROPDOWN_PANEL_CLASS,
} from "@/widgets/header/app-dropdown-styles";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

import { InspectorCanvasSection } from "./InspectorCanvasSection";
import { InspectorFooter } from "./InspectorFooter";
import { InspectorMultiSelectionBlock } from "./InspectorMultiSelectionBlock";
import { InspectorSingleSelectionBlock } from "./InspectorSingleSelectionBlock";
import {
  type InspectorColorPickerSession,
  InspectorColorPickerSessionProvider,
} from "./ui/InspectorColorPickerSessionProvider";

interface InspectorPanelProps {
  isExporting: boolean;
  mapRingFrameEditor: null | { elementId: string; frameId: string };
  project: EditorProject;
  /** True while post-quiet persist countdown, or save request in flight */
  saveFooterPending: boolean;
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
  saveFooterPending,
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
  const [plusUpgradeOpen, setPlusUpgradeOpen] = useState(false);

  const exportCreditCostLabel = useMemo(
    () =>
      applyTemplate(t("exportCreditCost"), {
        count: pricing.exportCost.toLocaleString(),
      }),
    [pricing.exportCost, t],
  );

  const exportCreditCostSubtitle = useMemo(
    () => (
      <span className="flex items-center gap-1 text-[11px] font-normal leading-tight tracking-[0.3px] text-muted-foreground">
        <CreditsIcon className="size-3 shrink-0" />
        {exportCreditCostLabel}
      </span>
    ),
    [exportCreditCostLabel],
  );

  const exportMenuItemClassName = useMemo(
    () =>
      cn(
        APP_DROPDOWN_ITEM_CLASS,
        "flex cursor-pointer flex-col items-start gap-0.5 py-2.5 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50",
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
      setPlusUpgradeOpen(true);

      return;
    }

    trackUmamiEvent("buy_credits_open", { reason: "balance_click" });
    onBuyCredits();
  }, [onBuyCredits, user]);

  const handleSelectExportPng = useCallback(() => {
    onExportPng();
  }, [onExportPng]);

  const handleSelectExportPdf = useCallback(() => {
    onExportPdf();
  }, [onExportPdf]);

  return (
    <InspectorColorPickerSessionProvider value={colorPickerSessionContextValue}>
      <div
        className={cn(
          "flex h-full min-h-0 flex-col border-l border-border transition-colors bg-card text-card-foreground",
        )}
      >
        <div className="flex w-full min-w-0 shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          {user ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-label={t("creditsBalanceAria")}
                  className="min-w-0 shrink gap-1 px-2 tabular-nums"
                  onClick={handleBuyCreditsClick}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <CreditsIcon className="size-4 shrink-0" />
                  <span className="truncate">
                    {user.credits.toLocaleString()} {t("credits")}
                  </span>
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
                <DropdownMenuItem
                  className={exportMenuItemClassName}
                  disabled={isExporting}
                  onSelect={handleSelectExportPng}
                >
                  <span>{t("exportPng")}</span>
                  {exportCreditCostSubtitle}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className={exportMenuItemClassName}
                  disabled={isExporting}
                  onSelect={handleSelectExportPdf}
                >
                  <span>{t("exportPdf")}</span>
                  {exportCreditCostSubtitle}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <ScrollArea className="min-h-0 min-w-0 flex-1 overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col gap-4 py-4">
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
        </ScrollArea>

        <InspectorFooter saveFooterPending={saveFooterPending} user={user} />
      </div>

      <ProjectsPlusUpgradeDialog
        onOpenChange={setPlusUpgradeOpen}
        open={plusUpgradeOpen}
        source="editor_credits_balance"
        variant="credits"
      />
    </InspectorColorPickerSessionProvider>
  );
};
