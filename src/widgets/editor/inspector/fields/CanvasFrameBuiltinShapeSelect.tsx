"use client";

import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { type ChangeEvent, useCallback, useId, useMemo, useRef, useState } from "react";

import {
  findFrameBuiltinShape,
  FRAME_BUILTIN_SHAPES,
  type FrameBuiltinShapeId,
} from "@/shared/lib/frame-nine-slice/catalog";
import { FRAME_BUILTIN_SHAPE_LABEL_BY_ID } from "@/shared/lib/frame-nine-slice/frame-builtin-shape-labels";
import { cn } from "@/shared/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, Input } from "@/shared/ui";

import { EditorSimpleBarScroll } from "../../ui/EditorSimpleBarScroll";
import { useInspectorDropdownSession } from "../ui/InspectorDropdownSessionProvider";

import { useCanvasFrameBuiltinShapePreview } from "./useCanvasFrameBuiltinShapePreview";

const FRAME_SHAPE_PREVIEW_COLOR = "#000000";

const TRIGGER_CLASS =
  "flex w-full flex-col gap-1.5 rounded-xl border border-input bg-transparent p-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50";

const SELECTED_TRIGGER_HEIGHT_CLASS = "h-[88px] overflow-hidden";

type CanvasFrameBuiltinShapePreviewFrameProps = {
  fileName: string;
  className?: string;
  fallbackLabel?: string;
  layout?: "card" | "inline";
};

const CanvasFrameBuiltinShapePreviewFrame = ({
  className,
  fallbackLabel,
  fileName,
  layout = "card",
}: CanvasFrameBuiltinShapePreviewFrameProps) => {
  const previewMarkup = useCanvasFrameBuiltinShapePreview({
    color: FRAME_SHAPE_PREVIEW_COLOR,
    fileName,
    opacity: 100,
  });

  return (
    <span
      className={cn(
        "block overflow-hidden rounded-lg bg-muted/20",
        layout === "card" ? "aspect-square w-full" : "size-12 min-w-0 shrink-0",
        className,
      )}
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

type CanvasFrameBuiltinShapeOptionProps = {
  builtinId: FrameBuiltinShapeId;
  fileName: string;
  isSelected: boolean;
  label: string;
  onSelect: (builtinId: FrameBuiltinShapeId) => void;
};

const CanvasFrameBuiltinShapeOption = ({
  builtinId,
  fileName,
  isSelected,
  label,
  onSelect,
}: CanvasFrameBuiltinShapeOptionProps) => {
  const handleSelect = useCallback(() => {
    onSelect(builtinId);
  }, [builtinId, onSelect]);

  return (
    <button
      className={cn(
        "flex w-full flex-col gap-1.5 rounded-lg p-1.5 text-left transition-colors hover:bg-accent",
        isSelected && "bg-accent",
      )}
      onClick={handleSelect}
      type="button"
    >
      <CanvasFrameBuiltinShapePreviewFrame fallbackLabel={label} fileName={fileName} layout="card" />
      <span className="truncate px-0.5 text-xs text-foreground">{label}</span>
    </button>
  );
};

type CanvasFrameBuiltinShapeSelectProps = {
  hasUserShape: boolean;
  selectedBuiltinId: FrameBuiltinShapeId | null;
  onSelect: (builtinId: FrameBuiltinShapeId) => void;
  onBlur?: () => void;
};

export const CanvasFrameBuiltinShapeSelect = ({
  hasUserShape,
  onBlur,
  onSelect,
  selectedBuiltinId,
}: CanvasFrameBuiltinShapeSelectProps) => {
  const dropdownId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const { onOpenChange, open } = useInspectorDropdownSession(dropdownId);
  const selectedShape = selectedBuiltinId ? findFrameBuiltinShape(selectedBuiltinId) : null;

  const triggerLabel = hasUserShape
    ? "Custom SVG selected"
    : selectedBuiltinId
      ? FRAME_BUILTIN_SHAPE_LABEL_BY_ID[selectedBuiltinId]
      : "Shape";

  const filteredShapes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return [...FRAME_BUILTIN_SHAPES];
    }

    return FRAME_BUILTIN_SHAPES.filter((shape) =>
      FRAME_BUILTIN_SHAPE_LABEL_BY_ID[shape.id].toLowerCase().includes(normalizedQuery),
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
        searchInputRef.current?.focus();
      });
    },
    [onBlur, onOpenChange],
  );

  const handleSelect = useCallback(
    (builtinId: FrameBuiltinShapeId) => {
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

  return (
    <DropdownMenu modal={false} onOpenChange={handleOpenChange} open={open}>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(TRIGGER_CLASS, !hasUserShape && selectedShape ? SELECTED_TRIGGER_HEIGHT_CLASS : undefined)}
          type="button"
        >
          {!hasUserShape && selectedShape ? (
            <CanvasFrameBuiltinShapePreviewFrame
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
                <CanvasFrameBuiltinShapeOption
                  builtinId={shape.id}
                  fileName={shape.fileName}
                  isSelected={!hasUserShape && selectedBuiltinId === shape.id}
                  key={shape.id}
                  label={FRAME_BUILTIN_SHAPE_LABEL_BY_ID[shape.id]}
                  onSelect={handleSelect}
                />
              ))
            ) : (
              <p className="px-1 py-2 text-center text-xs text-muted-foreground">No shapes found</p>
            )}
          </div>
        </EditorSimpleBarScroll>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
