"use client";

import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { type ChangeEvent, useCallback, useId, useMemo, useRef, useState } from "react";

import { filterGoogleFontFamilies, GOOGLE_FONT_FAMILIES } from "@/shared/lib/google-fonts/catalog";
import { cssFontFamilyValue } from "@/shared/lib/google-fonts/css-font-family";
import { useGoogleFontForRender } from "@/shared/lib/google-fonts/use-google-font-loader";
import { cn } from "@/shared/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, Input } from "@/shared/ui";

import { EditorSimpleBarScroll } from "../../ui/EditorSimpleBarScroll";

import { FontFamilyVirtualList } from "./FontFamilyVirtualList";
import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

const TRIGGER_CLASS =
  "flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-input bg-transparent px-2.5 py-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50";

type FontFamilyComboboxProps = {
  value: null | string | undefined;
  mixedPlaceholder?: string;
  onChange: (fontFamily: string) => void;
  onBlur?: () => void;
};

export const FontFamilyCombobox = ({ value, mixedPlaceholder, onChange, onBlur }: FontFamilyComboboxProps) => {
  const dropdownId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollParentRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const { onOpenChange, open } = useInspectorDropdownSession(dropdownId);
  const resolvedValue = value?.trim() ? value.trim() : null;

  useGoogleFontForRender(resolvedValue ?? undefined);

  const filteredFamilies = useMemo(() => filterGoogleFontFamilies(GOOGLE_FONT_FAMILIES, query), [query]);
  const triggerLabel = resolvedValue ?? mixedPlaceholder ?? "Select font";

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
    (family: string) => {
      onChange(family);
      onOpenChange(false);
    },
    [onChange, onOpenChange],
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
        <button className={TRIGGER_CLASS} type="button">
          <span
            className={cn("min-w-0 truncate", !resolvedValue && "text-muted-foreground")}
            style={resolvedValue ? { fontFamily: cssFontFamilyValue(resolvedValue) } : undefined}
          >
            {triggerLabel}
          </span>
          <ChevronDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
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
            placeholder="Search fonts…"
            ref={searchInputRef}
            value={query}
          />
        </div>

        <EditorSimpleBarScroll
          className="editor-simplebar--popover h-auto max-h-60 overscroll-contain"
          fill="constrained"
          scrollableNodeProps={{ ref: scrollParentRef }}
        >
          <FontFamilyVirtualList
            filteredFamilies={filteredFamilies}
            onSelect={handleSelect}
            open={open}
            resolvedValue={resolvedValue}
            scrollParentRef={scrollParentRef}
          />
        </EditorSimpleBarScroll>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
