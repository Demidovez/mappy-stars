"use client";

import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { useCallback, useId, useMemo, useRef, useState } from "react";

import {
  DIVIDER_BUILTIN_SHAPES,
  type DividerBuiltinShapeId,
  findDividerBuiltinShape,
} from "@/shared/lib/divider-shapes/catalog";
import { filterDividerBuiltinShapesByLabel } from "@/shared/lib/divider-shapes/filter-builtin-shapes";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, Input } from "@/shared/ui";

import { useInspectorDropdownSession } from "../ui/InspectorDropdownSessionProvider";

import { useDividerBuiltinShapePreview } from "./useDividerBuiltinShapePreview";

const DIVIDER_SHAPE_PREVIEW_COLOR = "#000000";

const TRIGGER_CLASS =
  "flex w-full flex-col gap-1.5 rounded-xl border border-input bg-transparent p-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50";

type DividerBuiltinShapePreviewFrameProps = {
  aspectRatio: number;
  fileName: string;
  className?: string;
  fallbackLabel?: string;
  layout?: "card" | "inline";
};

const DividerBuiltinShapePreviewFrame = ({
  aspectRatio,
  className,
  fallbackLabel,
  fileName,
  layout = "card",
}: DividerBuiltinShapePreviewFrameProps) => {
  const previewMarkup = useDividerBuiltinShapePreview({
    color: DIVIDER_SHAPE_PREVIEW_COLOR,
    fileName,
    opacity: 1,
  });

  return (
    <span
      className={cn(
        "block overflow-hidden rounded-lg bg-muted/20",
        layout === "card" ? "w-full" : "h-9 min-w-0 flex-1",
        className,
      )}
      style={layout === "card" ? { aspectRatio } : undefined}
    >
      {previewMarkup ? (
        <span
          aria-hidden
          className="block size-full [&_svg]:block [&_svg]:size-full"
          dangerouslySetInnerHTML={{ __html: previewMarkup }}
        />
      ) : (
        <span className="flex size-full items-center justify-center px-2 text-xs text-muted-foreground">
          {fallbackLabel}
        </span>
      )}
    </span>
  );
};

type DividerBuiltinShapeOptionProps = {
  aspectRatio: number;
  builtinId: DividerBuiltinShapeId;
  fileName: string;
  isSelected: boolean;
  label: string;
  onSelect: (builtinId: DividerBuiltinShapeId) => void;
};

const DividerBuiltinShapeOption = ({
  aspectRatio,
  builtinId,
  fileName,
  isSelected,
  label,
  onSelect,
}: DividerBuiltinShapeOptionProps) => {
  const handleSelect = useCallback(() => {
    onSelect(builtinId);
  }, [builtinId, onSelect]);

  return (
    <button
      aria-label={label}
      aria-pressed={isSelected}
      className={cn(
        "flex w-full flex-col gap-1.5 rounded-xl border bg-muted/20 p-1.5 text-left transition-colors",
        isSelected ? "border-2 border-[#00373e]" : "border-border hover:border-primary/40",
      )}
      onClick={handleSelect}
      type="button"
    >
      <DividerBuiltinShapePreviewFrame
        aspectRatio={aspectRatio}
        fallbackLabel={label}
        fileName={fileName}
        layout="card"
      />
      <span className="truncate px-0.5 text-xs text-foreground">{label}</span>
    </button>
  );
};

type DividerBuiltinShapeSelectProps = {
  hasUserShape: boolean;
  selectedBuiltinId: DividerBuiltinShapeId | null;
  onSelect: (builtinId: DividerBuiltinShapeId) => void;
  onBlur?: () => void;
};

export const DividerBuiltinShapeSelect = ({
  hasUserShape,
  onBlur,
  onSelect,
  selectedBuiltinId,
}: DividerBuiltinShapeSelectProps) => {
  const { t } = useLocale();
  const dropdownId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const { onOpenChange, open } = useInspectorDropdownSession(dropdownId);
  const selectedShape = selectedBuiltinId ? findDividerBuiltinShape(selectedBuiltinId) : null;

  const triggerLabel = hasUserShape
    ? t("dividerCustomShapeGallerySelected")
    : selectedShape
      ? t(selectedShape.labelKey)
      : t("dividerCustomShape");

  const filteredShapes = useMemo(
    () => filterDividerBuiltinShapesByLabel(DIVIDER_BUILTIN_SHAPES, query, (shape) => t(shape.labelKey)),
    [query, t],
  );

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      onOpenChange(nextOpen);

      if (!nextOpen) {
        setQuery("");
        onBlur?.();

        return;
      }

      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    },
    [onBlur, onOpenChange],
  );

  const handleSelect = useCallback(
    (builtinId: DividerBuiltinShapeId) => {
      onSelect(builtinId);
      onOpenChange(false);
    },
    [onOpenChange, onSelect],
  );

  const handleSearchKeyDown = useCallback((event: { stopPropagation: () => void }) => {
    event.stopPropagation();
  }, []);

  return (
    <DropdownMenu modal={false} onOpenChange={handleOpenChange} open={open}>
      <DropdownMenuTrigger asChild>
        <button className={TRIGGER_CLASS} type="button">
          {!hasUserShape && selectedShape ? (
            <DividerBuiltinShapePreviewFrame
              aspectRatio={selectedShape.aspectRatio}
              className="h-12 w-full"
              fileName={selectedShape.fileName}
              layout="inline"
            />
          ) : null}
          <span className="flex items-center justify-between gap-2">
            <span className="truncate">{triggerLabel}</span>
            <ChevronDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </span>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="flex w-(--radix-dropdown-menu-trigger-width) min-w-0 flex-col gap-2 overflow-hidden rounded-xl p-2"
        onCloseAutoFocus={(event) => event.preventDefault()}
        sideOffset={4}
      >
        <div className="relative">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            className="border-0 bg-transparent pl-8 shadow-none focus-visible:border-0 focus-visible:ring-0"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder={t("dividerShapeSearch")}
            ref={searchInputRef}
            value={query}
          />
        </div>

        <div className="flex max-h-60 flex-col gap-2 overflow-y-auto">
          {filteredShapes.length > 0 ? (
            filteredShapes.map((shape) => (
              <DividerBuiltinShapeOption
                aspectRatio={shape.aspectRatio}
                builtinId={shape.id}
                fileName={shape.fileName}
                isSelected={!hasUserShape && selectedBuiltinId === shape.id}
                key={shape.id}
                label={t(shape.labelKey)}
                onSelect={handleSelect}
              />
            ))
          ) : (
            <p className="px-1 py-2 text-center text-xs text-muted-foreground">{t("dividerShapeSearchEmpty")}</p>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
