"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { type RefObject, useCallback, useEffect, useRef } from "react";

import { cssFontFamilyValue } from "@/shared/lib/google-fonts/css-font-family";
import { useGoogleFontPreviewBatch, useGoogleFontPreviewReady } from "@/shared/lib/google-fonts/use-google-font-loader";
import { cn } from "@/shared/lib/utils";

const FONT_FAMILY_ROW_HEIGHT = 36;
const FONT_FAMILY_OVERSCAN = 12;

type FontFamilyOptionProps = {
  family: string;
  isSelected: boolean;
  onSelect: (family: string) => void;
};

const FontFamilyOption = ({ family, isSelected, onSelect }: FontFamilyOptionProps) => {
  const fontReady = useGoogleFontPreviewReady(family);

  const handleSelect = useCallback(() => {
    onSelect(family);
  }, [family, onSelect]);

  return (
    <button
      aria-label={family}
      aria-pressed={isSelected}
      className={cn(
        "flex h-9 w-full items-center rounded-lg px-2 text-left text-sm transition-opacity duration-150",
        isSelected ? "bg-accent text-accent-foreground" : "hover:bg-accent/50",
        fontReady ? "opacity-100" : "opacity-0",
      )}
      onClick={handleSelect}
      style={{ fontFamily: cssFontFamilyValue(family) }}
      type="button"
    >
      <span className="truncate">{family}</span>
    </button>
  );
};

export type FontFamilyVirtualListProps = {
  filteredFamilies: string[];
  open: boolean;
  resolvedValue: null | string;
  scrollParentRef: RefObject<HTMLDivElement | null>;
  onSelect: (family: string) => void;
};

export const FontFamilyVirtualList = ({
  filteredFamilies,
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

  virtualizerRef.current = virtualizer;

  useEffect(() => {
    if (!open) {
      return;
    }

    virtualizerRef.current.measure();
  }, [open, filteredFamilies.length]);

  const visibleFamilies = virtualizer
    .getVirtualItems()
    .map((virtualRow) => filteredFamilies[virtualRow.index])
    .filter((family): family is string => Boolean(family));

  useGoogleFontPreviewBatch(visibleFamilies);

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
            <FontFamilyOption family={family} isSelected={resolvedValue === family} onSelect={onSelect} />
          </div>
        );
      })}
    </div>
  );
};
