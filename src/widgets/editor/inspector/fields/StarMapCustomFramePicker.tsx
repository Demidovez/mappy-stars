"use client";

import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { type ChangeEvent, useCallback, useId, useMemo, useRef, useState } from "react";

import {
  findStarMapCustomFrame,
  type StarMapCustomFrameId,
  starMapCustomFramesForShape,
} from "@/shared/lib/star-map-frame/catalog";
import { cn } from "@/shared/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, Input } from "@/shared/ui";
import { ContactSupportDialog } from "@/widgets/contact-support";

import { EditorSimpleBarScroll } from "../../ui/EditorSimpleBarScroll";
import { Field } from "../ui/Field";
import { useInspectorDropdownSession } from "../ui/useInspectorDropdownSession";

import { StarMapCustomFrameOption } from "./StarMapCustomFrameOption";
import { StarMapCustomFramePreviewThumb } from "./StarMapCustomFramePreviewThumb";

import type { StarMapShape } from "@/shared/lib/star-map-config";

const TRIGGER_CLASS =
  "flex w-full flex-col gap-1.5 rounded-xl border border-input bg-transparent p-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50";

type StarMapCustomFramePickerProps = {
  selectedBuiltinId: null | StarMapCustomFrameId;
  /** Current map shape — the list shows only frames drawn for it. */
  shape: StarMapShape;
  onSelect: (builtinId: StarMapCustomFrameId) => void;
  onBlur?: () => void;
};

export const StarMapCustomFramePicker = ({
  onBlur,
  onSelect,
  selectedBuiltinId,
  shape,
}: StarMapCustomFramePickerProps) => {
  const dropdownId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const selectedOptionRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [frameRequestOpen, setFrameRequestOpen] = useState(false);
  const { onOpenChange, open } = useInspectorDropdownSession(dropdownId);
  const selectedFrame = selectedBuiltinId ? findStarMapCustomFrame(selectedBuiltinId) : null;
  const triggerLabel = selectedFrame?.label ?? "Frame";
  const framesForShape = useMemo(() => starMapCustomFramesForShape(shape), [shape]);

  const filteredFrames = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return [...framesForShape];
    }

    return framesForShape.filter((frame) => frame.label.toLowerCase().includes(normalizedQuery));
  }, [framesForShape, query]);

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

          if (selectedBuiltinId) {
            selectedOptionRef.current?.scrollIntoView({ block: "nearest" });
          }
        });
      });
    },
    [onBlur, onOpenChange, selectedBuiltinId],
  );

  const handleSelect = useCallback(
    (builtinId: StarMapCustomFrameId) => {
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
    setFrameRequestOpen(true);
  }, [onOpenChange]);

  return (
    <Field label="Frame style">
      <DropdownMenu modal={false} onOpenChange={handleOpenChange} open={open}>
        <DropdownMenuTrigger asChild>
          <button className={cn(TRIGGER_CLASS, selectedFrame ? "overflow-hidden" : undefined)} type="button">
            {selectedFrame ? (
              <StarMapCustomFramePreviewThumb className="w-full shrink-0" fileName={selectedFrame.fileName} />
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
              placeholder="Search frames…"
              ref={searchInputRef}
              value={query}
            />
          </div>

          <EditorSimpleBarScroll
            className="editor-simplebar--popover h-auto max-h-60 overscroll-contain"
            fill="constrained"
          >
            <div className="flex flex-col gap-2">
              {filteredFrames.length > 0 ? (
                filteredFrames.map((frame) => (
                  <StarMapCustomFrameOption
                    builtinId={frame.id}
                    buttonRef={selectedBuiltinId === frame.id ? selectedOptionRef : undefined}
                    fileName={frame.fileName}
                    isSelected={selectedBuiltinId === frame.id}
                    key={frame.id}
                    label={frame.label}
                    onSelect={handleSelect}
                  />
                ))
              ) : (
                <p className="px-1 py-2 text-center text-xs text-muted-foreground">No frames found</p>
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
        description="If you'd like to suggest a new star map frame or need something specific, tell us — we'll consider adding it. You can also add an Image element to use your own custom frame graphic."
        messagePlaceholder="Describe the frame you're looking for…"
        onOpenChange={setFrameRequestOpen}
        open={frameRequestOpen}
        origin="star_map_frame_request"
        source="star_map_frame_request"
        title="Need a different frame?"
      />
    </Field>
  );
};
