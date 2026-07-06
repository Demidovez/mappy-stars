"use client";

import { ChevronDownIcon, SearchIcon } from "lucide-react";
import {
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { filterGoogleFontFamilies, GOOGLE_FONT_FAMILIES } from "@/shared/lib/google-fonts/catalog";
import { cssFontFamilyValue } from "@/shared/lib/google-fonts/css-font-family";
import { preloadGoogleFontRenderReady } from "@/shared/lib/google-fonts/ensure-google-font-render-ready";
import { loadGoogleFontForRender } from "@/shared/lib/google-fonts/load-google-font";
import { useGoogleFontForRender } from "@/shared/lib/google-fonts/use-google-font-loader";
import { cn } from "@/shared/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, Input } from "@/shared/ui";

import { EditorSimpleBarScroll } from "../../ui/EditorSimpleBarScroll";

import { FontFamilyVirtualList } from "./FontFamilyVirtualList";
import { useInspectorFontFamilySession } from "./InspectorColorPickerSessionProvider";
import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

const TRIGGER_CLASS =
  "flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-input bg-transparent px-2.5 py-2 text-sm transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50";

const ARROW_NAVIGATION_DEBOUNCE_MS = 200;

type FontFamilyComboboxProps = {
  value: null | string | undefined;
  mixedPlaceholder?: string;
  onChange: (fontFamily: string) => void;
  onBlur?: () => void;
  resolveRenderWeight?: (fontFamily: string) => number;
};

function resolveAdjacentFamilyIndex(
  families: readonly string[],
  currentFamily: null | string,
  direction: -1 | 1,
): null | number {
  if (families.length === 0) {
    return null;
  }

  const currentIndex = currentFamily ? families.indexOf(currentFamily) : -1;

  if (currentIndex < 0) {
    return direction === 1 ? 0 : families.length - 1;
  }

  const nextIndex = currentIndex + direction;

  if (nextIndex < 0 || nextIndex >= families.length) {
    return currentIndex;
  }

  return nextIndex;
}

export const FontFamilyCombobox = ({
  value,
  mixedPlaceholder,
  onChange,
  onBlur,
  resolveRenderWeight,
}: FontFamilyComboboxProps) => {
  const dropdownId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollParentRef = useRef<HTMLDivElement>(null);
  const arrowApplyTimerRef = useRef<null | number>(null);
  const pendingArrowFamilyRef = useRef<null | string>(null);
  const [query, setQuery] = useState("");
  const [arrowPreviewFamily, setArrowPreviewFamily] = useState<null | string>(null);
  const { onOpenChange, open, openId } = useInspectorDropdownSession(dropdownId);
  const { onFontFamilyDismiss, onFontFamilyOpen } = useInspectorFontFamilySession();
  const resolvedValue = value?.trim() ? value.trim() : null;

  useGoogleFontForRender(resolvedValue ?? undefined);

  const filteredFamilies = useMemo(() => filterGoogleFontFamilies(GOOGLE_FONT_FAMILIES, query), [query]);
  const listHighlightedFamily = arrowPreviewFamily ?? resolvedValue;
  const triggerLabel = resolvedValue ?? mixedPlaceholder ?? "Select font";

  const clearArrowApplyTimer = useCallback(() => {
    if (arrowApplyTimerRef.current !== null) {
      window.clearTimeout(arrowApplyTimerRef.current);
      arrowApplyTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearArrowApplyTimer();
    };
  }, [clearArrowApplyTimer]);

  const resetArrowNavigation = useCallback(() => {
    clearArrowApplyTimer();
    pendingArrowFamilyRef.current = null;
    setArrowPreviewFamily(null);
  }, [clearArrowApplyTimer]);

  const applyFamilyPreview = useCallback(
    (family: string) => {
      const renderWeight = resolveRenderWeight?.(family) ?? 400;

      loadGoogleFontForRender(family, renderWeight);
      onChange(family);

      void preloadGoogleFontRenderReady(family, renderWeight);
    },
    [onChange, resolveRenderWeight],
  );

  const flushPendingArrowPreview = useCallback(() => {
    clearArrowApplyTimer();

    const pendingFamily = pendingArrowFamilyRef.current;

    if (!pendingFamily) {
      return;
    }

    pendingArrowFamilyRef.current = null;
    setArrowPreviewFamily(null);
    applyFamilyPreview(pendingFamily);
  }, [applyFamilyPreview, clearArrowApplyTimer]);

  const scheduleArrowPreviewApply = useCallback(
    (family: string) => {
      pendingArrowFamilyRef.current = family;
      clearArrowApplyTimer();

      arrowApplyTimerRef.current = window.setTimeout(() => {
        arrowApplyTimerRef.current = null;

        const pendingFamily = pendingArrowFamilyRef.current;

        if (!pendingFamily) {
          return;
        }

        pendingArrowFamilyRef.current = null;
        setArrowPreviewFamily(null);
        applyFamilyPreview(pendingFamily);
      }, ARROW_NAVIGATION_DEBOUNCE_MS);
    },
    [applyFamilyPreview, clearArrowApplyTimer],
  );

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        resetArrowNavigation();
        onFontFamilyOpen?.();
      } else {
        flushPendingArrowPreview();
        resetArrowNavigation();
      }

      onOpenChange(nextOpen);

      if (!nextOpen) {
        setQuery("");
        onFontFamilyDismiss?.();
        onBlur?.();

        return;
      }

      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    },
    [flushPendingArrowPreview, onBlur, onFontFamilyDismiss, onFontFamilyOpen, onOpenChange, resetArrowNavigation],
  );

  const closeDropdown = useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  const navigateFamily = useCallback(
    (direction: -1 | 1) => {
      const currentFamily = listHighlightedFamily;
      const nextIndex = resolveAdjacentFamilyIndex(filteredFamilies, currentFamily, direction);
      const nextFamily = nextIndex === null ? null : filteredFamilies[nextIndex];

      if (!nextFamily || nextFamily === currentFamily) {
        return;
      }

      setArrowPreviewFamily(nextFamily);
      scheduleArrowPreviewApply(nextFamily);
    },
    [filteredFamilies, listHighlightedFamily, scheduleArrowPreviewApply],
  );

  const selectFamilyWithPreload = useCallback(
    async (family: string) => {
      const renderWeight = resolveRenderWeight?.(family) ?? 400;

      await preloadGoogleFontRenderReady(family, renderWeight);
      onChange(family);
      closeDropdown();
    },
    [closeDropdown, onChange, resolveRenderWeight],
  );

  const handleSelect = useCallback(
    (family: string) => {
      void selectFamilyWithPreload(family);
    },
    [selectFamilyWithPreload],
  );

  const handlePreloadFamily = useCallback(
    (family: string) => {
      const renderWeight = resolveRenderWeight?.(family) ?? 400;

      loadGoogleFontForRender(family, renderWeight);
    },
    [resolveRenderWeight],
  );

  const handleSearchKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        navigateFamily(1);

        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        navigateFamily(-1);

        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        closeDropdown();

        return;
      }

      event.stopPropagation();
    },
    [closeDropdown, navigateFamily],
  );

  const handleSearchChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
  }, []);

  const handleCloseAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
  }, []);

  const handleTriggerPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (openId !== null && openId !== dropdownId) {
        event.preventDefault();
        onOpenChange(true);
      }
    },
    [dropdownId, onOpenChange, openId],
  );

  return (
    <DropdownMenu modal={false} onOpenChange={handleOpenChange} open={open}>
      <DropdownMenuTrigger asChild>
        <button className={TRIGGER_CLASS} onPointerDown={handleTriggerPointerDown} type="button">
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
            onPreloadFamily={handlePreloadFamily}
            onSelect={handleSelect}
            open={open}
            resolvedValue={listHighlightedFamily}
            scrollParentRef={scrollParentRef}
          />
        </EditorSimpleBarScroll>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
