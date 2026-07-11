"use client";

import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { type ChangeEvent, type RefObject, useCallback, useId, useMemo, useRef, useState } from "react";

import {
  DIVIDER_BUILTIN_SHAPES,
  type DividerBuiltinShapeId,
  findDividerBuiltinShape,
} from "@/shared/lib/divider-shapes/catalog";
import { DIVIDER_BUILTIN_SHAPE_LABEL_BY_ID } from "@/shared/lib/divider-shapes/divider-builtin-shape-labels";
import { cn } from "@/shared/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, Input } from "@/shared/ui";
import { ContactSupportDialog } from "@/widgets/contact-support";

import { EditorSimpleBarScroll } from "../../ui/EditorSimpleBarScroll";
import { useInspectorDropdownSession } from "../ui/InspectorDropdownSessionProvider";

import { useDividerBuiltinShapePreview } from "./useDividerBuiltinShapePreview";

const DIVIDER_SHAPE_PREVIEW_COLOR = "#000000";

const TRIGGER_CLASS =
  "flex w-full flex-col gap-1.5 rounded-xl border border-input bg-transparent p-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50";

const SELECTED_TRIGGER_HEIGHT_CLASS = "h-[88px] overflow-hidden";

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
        layout === "card" ? "w-full" : "min-w-0 shrink-0",
        className,
      )}
      style={layout === "card" ? { aspectRatio } : undefined}
    >
      {previewMarkup ? (
        <span
          aria-hidden
          className="block size-full [&_svg]:block [&_svg]:size-full dark:[&_svg]:invert"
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
  buttonRef?: RefObject<HTMLButtonElement | null>;
  onSelect: (builtinId: DividerBuiltinShapeId) => void;
};

const DividerBuiltinShapeOption = ({
  aspectRatio,
  builtinId,
  buttonRef,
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
        isSelected
          ? "border-2 border-[#00373e] dark:border-white"
          : "border-border hover:border-primary/40 hover:bg-[#edf1f1] dark:hover:bg-[#2e2e2e]",
      )}
      onClick={handleSelect}
      ref={buttonRef}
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
  const dropdownId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const selectedOptionRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [shapeRequestOpen, setShapeRequestOpen] = useState(false);
  const { onOpenChange, open } = useInspectorDropdownSession(dropdownId);
  const selectedShape = selectedBuiltinId ? findDividerBuiltinShape(selectedBuiltinId) : null;

  const triggerLabel = hasUserShape
    ? "Custom SVG selected"
    : selectedBuiltinId
      ? DIVIDER_BUILTIN_SHAPE_LABEL_BY_ID[selectedBuiltinId]
      : "Shape";

  const filteredShapes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return [...DIVIDER_BUILTIN_SHAPES];
    }

    return DIVIDER_BUILTIN_SHAPES.filter((shape) =>
      DIVIDER_BUILTIN_SHAPE_LABEL_BY_ID[shape.id].toLowerCase().includes(normalizedQuery),
    );
  }, [query]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      onOpenChange(nextOpen);

      if (!nextOpen) {
        setQuery("");
        onBlur?.();

        return;
      }

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          searchInputRef.current?.focus();

          if (!hasUserShape && selectedBuiltinId) {
            selectedOptionRef.current?.scrollIntoView({ block: "nearest" });
          }
        });
      });
    },
    [hasUserShape, onBlur, onOpenChange, selectedBuiltinId],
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

  const handleSearchChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
  }, []);

  const handleCloseAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
  }, []);

  const handleNeedMoreClick = useCallback(() => {
    onOpenChange(false);
    setShapeRequestOpen(true);
  }, [onOpenChange]);

  return (
    <>
      <DropdownMenu modal={false} onOpenChange={handleOpenChange} open={open}>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(TRIGGER_CLASS, !hasUserShape && selectedShape ? SELECTED_TRIGGER_HEIGHT_CLASS : undefined)}
            type="button"
          >
            {!hasUserShape && selectedShape ? (
              <DividerBuiltinShapePreviewFrame
                aspectRatio={selectedShape.aspectRatio}
                className="h-12 w-full shrink-0"
                fileName={selectedShape.fileName}
                layout="inline"
              />
            ) : null}
            <span className="flex min-h-0 shrink-0 items-center justify-between gap-2">
              <span className="truncate">{triggerLabel}</span>
              <ChevronDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            </span>
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="start"
          className="flex w-(--radix-dropdown-menu-trigger-width) min-w-0 flex-col gap-2 overflow-hidden rounded-xl p-2"
          onCloseAutoFocus={handleCloseAutoFocus}
          sideOffset={4}
        >
          <div className="relative">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              className="border-0 bg-transparent pl-8 shadow-none focus-visible:border-0 focus-visible:ring-0"
              onChange={handleSearchChange}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search shapes…"
              ref={searchInputRef}
              value={query}
            />
          </div>

          <EditorSimpleBarScroll
            className="editor-simplebar--popover h-auto max-h-60 overscroll-contain"
            fill="constrained"
          >
            <div className="flex flex-col gap-2">
              {filteredShapes.length > 0 ? (
                filteredShapes.map((shape) => (
                  <DividerBuiltinShapeOption
                    aspectRatio={shape.aspectRatio}
                    builtinId={shape.id}
                    buttonRef={!hasUserShape && selectedBuiltinId === shape.id ? selectedOptionRef : undefined}
                    fileName={shape.fileName}
                    isSelected={!hasUserShape && selectedBuiltinId === shape.id}
                    key={shape.id}
                    label={DIVIDER_BUILTIN_SHAPE_LABEL_BY_ID[shape.id]}
                    onSelect={handleSelect}
                  />
                ))
              ) : (
                <p className="px-1 py-2 text-center text-xs text-muted-foreground">No shapes found</p>
              )}
              <button
                className="w-full cursor-pointer rounded-lg border border-[#00373e] px-1.5 py-2 text-center text-xs font-medium text-primary transition-colors hover:bg-[#edf1f1] dark:border-[#666666] dark:hover:bg-[#2e2e2e]"
                onClick={handleNeedMoreClick}
                type="button"
              >
                Need more?
              </button>
            </div>
          </EditorSimpleBarScroll>
        </DropdownMenuContent>
      </DropdownMenu>

      <ContactSupportDialog
        description="If you'd like to suggest a new divider shape or need something specific, tell us — we'll consider adding it."
        messagePlaceholder="Describe the shape you're looking for…"
        onOpenChange={setShapeRequestOpen}
        open={shapeRequestOpen}
        origin="divider_shape_request"
        source="divider_shape_request"
        title="Need a different shape?"
      />
    </>
  );
};
