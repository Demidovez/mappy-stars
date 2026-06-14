import { ChevronDownIcon, DownloadIcon, Loader2Icon, SparklesIcon } from "lucide-react";
import { useCallback, useMemo } from "react";

import { type EditorElement, type EditorProject } from "@/entities/project";
import { type ApiUser } from "@/shared/api";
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

import { InspectorCanvasSection } from "./InspectorCanvasSection";
import { InspectorChangelogFooter } from "./InspectorChangelogFooter";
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
    trackUmamiEvent("buy_credits_open", { reason: "balance_click" });
    onBuyCredits();
  }, [onBuyCredits]);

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
                  <SparklesIcon aria-hidden className="size-4 shrink-0 text-primary" />
                  <span className="truncate">
                    {user.credits.toLocaleString()} {t("credits")}
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("creditsTooltipLine1")}</TooltipContent>
            </Tooltip>
          ) : (
            <span />
          )}
          <div className="min-w-0 shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  aria-label={t("export")}
                  className="gap-1"
                  disabled={isExporting}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <DownloadIcon aria-hidden className="size-4 shrink-0 opacity-70" />
                  <span className="inline-grid min-w-0 shrink justify-items-stretch">
                    <span aria-hidden className="invisible col-start-1 row-start-1 min-w-0 truncate">
                      {t("export")}
                    </span>
                    {isExporting ? (
                      <span className="col-start-1 row-start-1 flex min-h-5 items-center justify-center">
                        <Loader2Icon aria-hidden className="size-4 shrink-0 animate-spin opacity-70" />
                      </span>
                    ) : (
                      <span className="col-start-1 row-start-1 min-w-0 truncate">{t("export")}</span>
                    )}
                  </span>
                  <ChevronDownIcon className="size-4 shrink-0 opacity-70" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-40">
                <DropdownMenuItem disabled={isExporting} onSelect={handleSelectExportPng}>
                  {t("exportPng")}
                </DropdownMenuItem>
                <DropdownMenuItem disabled={isExporting} onSelect={handleSelectExportPdf}>
                  {t("exportPdf")}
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

        <InspectorChangelogFooter saveFooterPending={saveFooterPending} user={user} />
      </div>
    </InspectorColorPickerSessionProvider>
  );
};
