"use client";

import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Card, Skeleton } from "@/shared/ui";

import { EDITOR_WORKSPACE_BG_CLASS, VIEWPORT_PADDING } from "./canvas-stage/utils/constants";
import { LAYER_ROW_HEIGHT_PX } from "./element-tree/layer-row-metrics";
import { useEditorLayoutMode } from "./hooks/useEditorLayoutMode";
import { EDITOR_PANEL_CARD_CLASS } from "./panel-card-styles";

const LAYER_ROW_COUNT = 4;
const INSPECTOR_SECTION_COUNT = 3;
const INSPECTOR_SECTION_FIELD_COUNT = 3;

const EditorHeaderSkeleton = ({ className }: { className?: string }) => {
  return (
    <div className={cn("flex min-w-0 items-center gap-1.5 py-1.5 pl-1.5 pr-3", className)}>
      <Skeleton aria-hidden className="size-7 shrink-0 rounded-full" />
      <Skeleton aria-hidden className="h-5 min-w-0 flex-1 rounded-md" />
      <Skeleton aria-hidden className="size-7 shrink-0 rounded-full" />
    </div>
  );
};

const EditorLayerTabsSkeleton = () => {
  return (
    <div className="px-3 pt-3 pb-0">
      <div aria-hidden className="grid h-9 w-full grid-cols-2 gap-[3px] rounded-2xl bg-muted p-[3px]">
        <Skeleton className="h-full min-h-0 w-full rounded-xl bg-background" />
        <Skeleton className="h-full min-h-0 w-full rounded-xl bg-background" />
      </div>
    </div>
  );
};

const EditorLayerRowsSkeleton = () => {
  return (
    <div className="flex flex-col gap-1 px-3 pt-1 pb-3">
      {Array.from({ length: LAYER_ROW_COUNT }, (_, index) => (
        <div
          aria-hidden
          className="flex items-center gap-2 rounded-lg px-2"
          key={index}
          style={{ height: LAYER_ROW_HEIGHT_PX }}
        >
          <Skeleton className="size-4 shrink-0 rounded-sm" />
          <Skeleton className="h-3.5 min-w-0 flex-1 rounded-md" />
          <Skeleton className="size-6 shrink-0 rounded-md" />
        </div>
      ))}
    </div>
  );
};

const EditorPosterSkeletonContent = ({ className }: { className?: string }) => {
  return (
    <div aria-hidden className={cn("relative box-border shrink-0 bg-white", className)}>
      <div className="pointer-events-none absolute inset-[50px] border-4 border-muted" />
      <div className="box-border flex h-full min-h-0 flex-col items-center p-[50px]">
        <Skeleton className="mt-[10%] aspect-square w-[92%] max-w-full shrink-0 rounded-full" />
        <div className="flex w-full flex-1 flex-col items-center justify-end gap-4 pb-2">
          <Skeleton className="h-4 w-[68%] rounded-sm" />
          <Skeleton className="h-3.5 w-[55%] rounded-sm" />
          <div className="mt-2 flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-[38%] rounded-sm" />
            <Skeleton className="h-3 w-[36%] rounded-sm" />
          </div>
        </div>
      </div>
    </div>
  );
};

const EditorCanvasPosterSkeleton = ({ className }: { className?: string }) => {
  return (
    <div
      className={cn(
        "box-border flex h-full min-h-0 w-full items-center justify-center",
        EDITOR_WORKSPACE_BG_CLASS,
        className,
      )}
      style={{ padding: VIEWPORT_PADDING / 2 }}
    >
      <EditorPosterSkeletonContent className="aspect-2480/3508 h-full max-h-full w-auto max-w-full" />
    </div>
  );
};

const EditorInspectorFooterSkeleton = () => {
  return (
    <div aria-hidden className="flex w-full flex-col gap-2">
      <div className="flex h-8 w-full items-center">
        <div className="flex h-8 items-center gap-1.5 rounded-full px-3">
          <Skeleton className="size-4 shrink-0 rounded-full" />
          <Skeleton className="h-4 w-12 rounded-md" />
        </div>
      </div>

      <div className="flex h-8 w-full items-center justify-between gap-2">
        <Skeleton className="h-8 w-18 shrink-0 rounded-full" />
        <Skeleton className="h-8 w-26 shrink-0 rounded-full" />
      </div>
    </div>
  );
};

const EditorInspectorSectionsSkeleton = () => {
  return (
    <>
      {Array.from({ length: INSPECTOR_SECTION_COUNT }, (_, index) => (
        <Card
          aria-hidden
          className={cn("pointer-events-auto w-full shrink-0", EDITOR_PANEL_CARD_CLASS)}
          key={index}
          size="sm"
        >
          <div className="flex flex-col gap-4 px-4 py-4">
            <Skeleton className="h-4 w-24 rounded-md" />
            {Array.from({ length: INSPECTOR_SECTION_FIELD_COUNT }, (_, fieldIndex) => (
              <Skeleton className="h-9 w-full rounded-md" key={fieldIndex} />
            ))}
          </div>
        </Card>
      ))}
    </>
  );
};

const EditorDesktopSkeleton = () => {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="absolute inset-0 z-0 min-h-0 min-w-0">
        <EditorCanvasPosterSkeleton />
      </div>

      <div className="pointer-events-none absolute inset-y-0 left-0 z-20 flex h-full w-[300px] min-h-0 shrink-0 flex-col py-3 pr-3 pl-4">
        <div className="pointer-events-auto flex h-full min-h-0 flex-col gap-4">
          <Card className={cn("shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
            <EditorHeaderSkeleton />
          </Card>

          <div className="flex max-h-[50%] min-h-0 shrink-0 flex-col">
            <Card className={cn("flex w-full flex-col", EDITOR_PANEL_CARD_CLASS)} size="sm">
              <EditorLayerTabsSkeleton />
              <EditorLayerRowsSkeleton />
            </Card>
          </div>

          <Card className={cn("mt-auto shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
            <div className="px-4 py-3">
              <EditorInspectorFooterSkeleton />
            </div>
          </Card>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-y-0 right-0 z-20 flex h-full w-[320px] min-h-0 shrink-0 flex-col gap-4 pt-3 pr-4 pl-3">
        <Card className={cn("pointer-events-auto shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
          <div className="px-4 py-3">
            <Skeleton aria-hidden className="h-8 w-full rounded-full" />
          </div>
        </Card>

        <div className="pointer-events-auto flex min-h-0 flex-1 flex-col gap-4 overflow-hidden pb-4">
          <EditorInspectorSectionsSkeleton />
        </div>
      </div>
    </div>
  );
};

const EditorMobileSkeleton = () => {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <Card
        className={cn(
          "pointer-events-auto z-20 shrink-0 rounded-none border-x-0 border-t-0 shadow-none",
          EDITOR_PANEL_CARD_CLASS,
        )}
        size="sm"
      >
        <div className="flex min-w-0 items-center gap-1 pr-2">
          <div className="min-w-0 flex-1">
            <EditorHeaderSkeleton />
          </div>
          <Skeleton aria-hidden className="size-7 shrink-0 rounded-full" />
          <Skeleton aria-hidden className="h-8 w-8 shrink-0 rounded-md" />
        </div>
      </Card>

      <div className="relative min-h-0 min-w-0 flex-1 pb-[calc(3.75rem+env(safe-area-inset-bottom))]">
        <EditorCanvasPosterSkeleton />
      </div>

      <nav
        aria-hidden
        className="editor-mobile-bottom-nav pointer-events-none absolute inset-x-0 bottom-0 z-50 flex shrink-0 items-stretch gap-0.5 border-t border-border bg-background/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-1.5" key={index}>
            <Skeleton className="size-5 rounded-md" />
            <Skeleton className="h-2 w-10 rounded-md" />
          </div>
        ))}
      </nav>
    </div>
  );
};

export const EditorSkeleton = () => {
  const { t } = useLocale();
  const { isMobile } = useEditorLayoutMode();

  return (
    <div
      aria-busy="true"
      aria-label={t("loading")}
      className="flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground transition-colors duration-200"
      role="status"
    >
      {isMobile ? <EditorMobileSkeleton /> : <EditorDesktopSkeleton />}
    </div>
  );
};
