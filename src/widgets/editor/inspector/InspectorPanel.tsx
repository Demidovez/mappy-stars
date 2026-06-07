import { ChevronDownIcon, DownloadIcon, Loader2Icon } from "lucide-react";
import { useCallback, useMemo } from "react";

import { type EditorElement, type EditorProject } from "@/entities/project";
import { type ApiUser } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  ScrollArea,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";

import { InspectorCanvasSection } from "./InspectorCanvasSection";
import { InspectorChangelogFooter } from "./InspectorChangelogFooter";
import { InspectorMultiSelectionBlock } from "./InspectorMultiSelectionBlock";
import { InspectorSingleSelectionBlock } from "./InspectorSingleSelectionBlock";
import {
  InspectorColorPickerSessionProvider,
  type InspectorColorPickerSession,
} from "./ui/InspectorColorPickerSessionProvider";

interface InspectorPanelProps {
  project: EditorProject;
  selectedElements: EditorElement[];
  user: ApiUser | null;
  /** True while post-quiet persist countdown, or save request in flight */
  saveFooterPending: boolean;
  onExportPng: () => void;
  onExportPdf: () => void;
  isExporting: boolean;
  onProjectFieldChange: (
    field: keyof Pick<
      EditorProject,
      | "posterWidth"
      | "posterHeight"
      | "backgroundColor"
      | "posterBackgroundUserImageId"
      | "posterBackgroundObjectFit"
      | "posterBackgroundObjectPosition"
      | "posterBackgroundImageVisible"
    >,
    value: string | number | null | boolean,
  ) => void;
  /** While any floating color picker is open; pause autosave timer resets from live drag. */
  onColorPickerOpen?: () => void;
  /** When any floating color picker closes; start persist / autosave countdown. */
  onColorPickerDismiss?: () => void;
  onPosterCanvasSizeChange: (posterWidth: number, posterHeight: number) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  mapRingFrameEditor: { elementId: string; frameId: string } | null;
  onMapRingFrameEditorChange: (next: { elementId: string; frameId: string } | null) => void;
  onDuplicateLayer: (elementId: string) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onOpenLayerRename: (payload: { elementId: string; draft: string }) => void;
  onClearSelection: () => void;
}

export function InspectorPanel({
  project,
  selectedElements,
  user,
  saveFooterPending,
  onExportPng,
  onExportPdf,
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
}: InspectorPanelProps) {
  const { t } = useLocale();

  const colorPickerSessionContextValue = useMemo((): InspectorColorPickerSession => {
    const next: InspectorColorPickerSession = {};

    if (onColorPickerOpen != null) {
      next.onPickerOpen = onColorPickerOpen;
    }

    if (onColorPickerDismiss != null) {
      next.onPickerDismiss = onColorPickerDismiss;
    }

    return next;
  }, [onColorPickerOpen, onColorPickerDismiss]);

  const primaryElement = selectedElements[0] ?? null;
  const multiCount = selectedElements.length;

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
        <div className="flex w-full min-w-0 shrink-0 items-center justify-end gap-2 border-b border-border px-4 py-2.5">
          <div className="min-w-0 shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isExporting}
                  className="gap-1"
                  aria-label={t("export")}
                >
                  <DownloadIcon className="size-4 shrink-0 opacity-70" aria-hidden />
                  <span className="inline-grid min-w-0 shrink justify-items-stretch">
                    <span className="invisible col-start-1 row-start-1 min-w-0 truncate" aria-hidden>
                      {t("export")}
                    </span>
                    {isExporting ? (
                      <span className="col-start-1 row-start-1 flex min-h-5 items-center justify-center">
                        <Loader2Icon className="size-4 shrink-0 animate-spin opacity-70" aria-hidden />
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
                project={project}
                user={user}
                onProjectFieldChange={onProjectFieldChange}
                onPosterCanvasSizeChange={onPosterCanvasSizeChange}
              />
            ) : multiCount === 1 && primaryElement != null ? (
              <InspectorSingleSelectionBlock
                primaryElement={primaryElement}
                posterWidth={project.posterWidth}
                posterHeight={project.posterHeight}
                user={user}
                t={t}
                mapRingFrameEditor={mapRingFrameEditor}
                onMapRingFrameEditorChange={onMapRingFrameEditorChange}
                onElementChange={onElementChange}
                onConfigChange={onConfigChange}
                onClearSelection={onClearSelection}
                onDuplicateLayer={onDuplicateLayer}
                onRemoveLayer={onRemoveLayer}
                onToggleLayerVisibility={onToggleLayerVisibility}
                onOpenLayerRename={onOpenLayerRename}
              />
            ) : (
              <InspectorMultiSelectionBlock
                elements={selectedElements}
                posterWidth={project.posterWidth}
                posterHeight={project.posterHeight}
                user={user}
                t={t}
                onClearSelection={onClearSelection}
                onElementChange={onElementChange}
                onConfigChange={onConfigChange}
              />
            )}
          </div>
        </ScrollArea>

        <InspectorChangelogFooter saveFooterPending={saveFooterPending} user={user} />
      </div>
    </InspectorColorPickerSessionProvider>
  );
}
