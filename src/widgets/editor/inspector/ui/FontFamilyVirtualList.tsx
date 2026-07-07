"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { type RefObject, useCallback, useEffect, useRef } from "react";

import { cn } from "@/shared/lib/utils";
import { DROPDOWN_ITEM_HIGHLIGHT_CLASS, DROPDOWN_ITEM_SELECTED_CLASS } from "@/shared/ui/dropdown-item-interaction";

import { FontFamilyPreviewLabel } from "./FontFamilyPreviewLabel";

const FONT_FAMILY_ROW_HEIGHT = 36;
const FONT_FAMILY_OVERSCAN = 12;

type FontFamilyOptionProps = {
  family: string;
  isSelected: boolean;
  onPreloadFamily: (family: string) => void;
  onSelect: (family: string) => void;
};

const FontFamilyOption = ({ family, isSelected, onPreloadFamily, onSelect }: FontFamilyOptionProps) => {
  const handleSelect = useCallback(() => {
    onSelect(family);
  }, [family, onSelect]);

  const handlePointerDown = useCallback(() => {
    onPreloadFamily(family);
  }, [family, onPreloadFamily]);

  return (
    <button
      aria-label={family}
      aria-pressed={isSelected}
      className={cn(
        "flex h-9 w-full items-center rounded-lg px-2 text-left text-sm text-foreground transition-colors duration-150 ease-out",
        isSelected ? DROPDOWN_ITEM_SELECTED_CLASS : DROPDOWN_ITEM_HIGHLIGHT_CLASS,
      )}
      onClick={handleSelect}
      onPointerDown={handlePointerDown}
      type="button"
    >
      <FontFamilyPreviewLabel family={family} />
    </button>
  );
};

export type FontFamilyVirtualListProps = {
  filteredFamilies: string[];
  open: boolean;
  resolvedValue: null | string;
  scrollParentRef: RefObject<HTMLDivElement | null>;
  onSelect: (family: string) => void;
  onPreloadFamily?: (family: string) => void;
};

export const FontFamilyVirtualList = ({
  filteredFamilies,
  onPreloadFamily,
  onSelect,
  open,
  resolvedValue,
  scrollParentRef,
}: FontFamilyVirtualListProps) => {
  "use no memo";

  // TanStack Virtual returns unstable function refs; React Compiler skips this component via "use no memo".
  // eslint-disable-next-line react-hooks/incompatible-library -- intentional third-party virtualizer
  const virtualizer = useVirtualizer({
    count: filteredFamilies.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => FONT_FAMILY_ROW_HEIGHT,
    overscan: FONT_FAMILY_OVERSCAN,
  });

  const virtualizerRef = useRef(virtualizer);
  const didScrollToSelectionRef = useRef(false);
  const prevResolvedValueRef = useRef<null | string>(resolvedValue);

  virtualizerRef.current = virtualizer;

  useEffect(() => {
    if (!open) {
      didScrollToSelectionRef.current = false;
      prevResolvedValueRef.current = resolvedValue;

      return;
    }

    const virtualizer = virtualizerRef.current;

    virtualizer.measure();

    if (!resolvedValue) {
      return;
    }

    const selectedIndex = filteredFamilies.indexOf(resolvedValue);

    if (selectedIndex < 0) {
      return;
    }

    const scrollToSelected = () => {
      virtualizerRef.current.scrollToIndex(selectedIndex, { align: "auto" });
    };

    if (!didScrollToSelectionRef.current) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          scrollToSelected();
          didScrollToSelectionRef.current = true;
          prevResolvedValueRef.current = resolvedValue;
        });
      });

      return;
    }

    if (prevResolvedValueRef.current !== resolvedValue) {
      scrollToSelected();
      prevResolvedValueRef.current = resolvedValue;
    }
  }, [filteredFamilies, open, resolvedValue]);

  if (filteredFamilies.length === 0) {
    return <p className="px-1 py-2 text-center text-xs text-muted-foreground">No fonts found</p>;
  }

  return (
    <div
      className="relative w-full"
      style={{
        height: virtualizer.getTotalSize(),
      }}
    >
      {virtualizer.getVirtualItems().map((virtualRow) => {
        const family = filteredFamilies[virtualRow.index];

        if (!family) {
          return null;
        }

        return (
          <div
            className="absolute top-0 left-0 w-full"
            key={family}
            style={{
              height: `${virtualRow.size}px`,
              transform: `translateY(${virtualRow.start}px)`,
            }}
          >
            <FontFamilyOption
              family={family}
              isSelected={resolvedValue === family}
              onPreloadFamily={onPreloadFamily ?? (() => undefined)}
              onSelect={onSelect}
            />
          </div>
        );
      })}
    </div>
  );
};
