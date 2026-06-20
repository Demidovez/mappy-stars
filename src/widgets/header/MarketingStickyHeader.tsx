"use client";

import { createContext, type ReactNode, useContext, useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/shared/lib/utils";

import {
  MARKETING_HEADER_INNER_BASE_CLASS,
  MARKETING_HEADER_INNER_COMPACT_CLASS,
  MARKETING_HEADER_INNER_EXPANDED_CLASS,
  MARKETING_HEADER_LAYOUT_TRANSITION,
  MARKETING_HEADER_SCROLL_COMPACT_ENTER,
  MARKETING_HEADER_SCROLL_COMPACT_EXIT,
  MARKETING_HEADER_SHELL_PADDING_COMPACT,
  MARKETING_HEADER_SHELL_PADDING_EXPANDED,
  MARKETING_HEADER_TRANSITION_MS,
  readMarketingHeaderCompactFromDocument,
  writeMarketingHeaderCompactToDocument,
} from "./marketing-layout";

type MarketingHeaderCompactContextValue = {
  isCompact: boolean;
};

const MarketingHeaderCompactContext = createContext<MarketingHeaderCompactContextValue>({
  isCompact: false,
});

export const useMarketingHeaderCompact = () => useContext(MarketingHeaderCompactContext);

function resolveCompactScrollState(scrollY: number, isCompact: boolean) {
  if (isCompact) {
    return scrollY > MARKETING_HEADER_SCROLL_COMPACT_EXIT;
  }

  return scrollY > MARKETING_HEADER_SCROLL_COMPACT_ENTER;
}

type MarketingStickyHeaderProps = {
  children: ReactNode;
  maxWidth: "720" | "1240";
  compact?: boolean;
};

export const MarketingStickyHeader = ({ children, compact = false, maxWidth }: MarketingStickyHeaderProps) => {
  const [isCompact, setIsCompact] = useState(readMarketingHeaderCompactFromDocument);
  const [transitionEnabled, setTransitionEnabled] = useState(false);
  const compactLockedRef = useRef(false);
  const lockTimeoutRef = useRef<null | ReturnType<typeof setTimeout>>(null);

  useLayoutEffect(() => {
    if (!compact) {
      return;
    }

    const lockCompactTransition = () => {
      compactLockedRef.current = true;

      if (lockTimeoutRef.current) {
        clearTimeout(lockTimeoutRef.current);
      }

      lockTimeoutRef.current = setTimeout(() => {
        compactLockedRef.current = false;
      }, MARKETING_HEADER_TRANSITION_MS);
    };

    const onScroll = () => {
      if (compactLockedRef.current) {
        return;
      }

      setIsCompact((current) => {
        const next = resolveCompactScrollState(window.scrollY, current);

        if (next === current) {
          return current;
        }

        lockCompactTransition();

        return next;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    const transitionFrameId = requestAnimationFrame(() => {
      setTransitionEnabled(true);
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(transitionFrameId);

      if (lockTimeoutRef.current) {
        clearTimeout(lockTimeoutRef.current);
      }
    };
  }, [compact]);

  useLayoutEffect(() => {
    if (!compact) {
      return;
    }

    writeMarketingHeaderCompactToDocument(isCompact);
  }, [compact, isCompact]);

  const isCompactActive = compact && isCompact;
  const layoutTransition = compact && transitionEnabled && MARKETING_HEADER_LAYOUT_TRANSITION;

  const shellPadding = isCompactActive
    ? MARKETING_HEADER_SHELL_PADDING_COMPACT
    : MARKETING_HEADER_SHELL_PADDING_EXPANDED;

  return (
    <MarketingHeaderCompactContext.Provider value={{ isCompact: isCompactActive }}>
      <header
        className={cn(
          "sticky top-0 z-50 w-full bg-[#f7f6f4]/90 backdrop-blur supports-backdrop-filter:bg-[#f7f6f4]/80",
          compact && layoutTransition,
          shellPadding,
        )}
        data-marketing-sticky-header=""
        suppressHydrationWarning
      >
        <div
          className={cn(
            "mx-auto px-4 sm:px-6",
            maxWidth === "1240" ? "max-w-[1240px] lg:px-8" : "max-w-[720px]",
            MARKETING_HEADER_INNER_BASE_CLASS,
            layoutTransition,
            isCompactActive ? MARKETING_HEADER_INNER_COMPACT_CLASS : MARKETING_HEADER_INNER_EXPANDED_CLASS,
          )}
          data-marketing-header-inner=""
          suppressHydrationWarning
        >
          {children}
        </div>
      </header>
    </MarketingHeaderCompactContext.Provider>
  );
};
