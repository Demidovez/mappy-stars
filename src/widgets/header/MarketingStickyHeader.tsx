"use client";

import { createContext, type ReactNode, useContext, useLayoutEffect, useState } from "react";

import { cn } from "@/shared/lib/utils";

import {
  MARKETING_HEADER_INNER_BASE_CLASS,
  MARKETING_HEADER_INNER_COMPACT_CLASS,
  MARKETING_HEADER_INNER_EXPANDED_CLASS,
  MARKETING_HEADER_LAYOUT_TRANSITION,
  MARKETING_HEADER_SHELL_PADDING_COMPACT,
  MARKETING_HEADER_SHELL_PADDING_EXPANDED,
} from "./marketing-layout";
import { useMarketingHeaderCompactFromScroll } from "./useMarketingHeaderCompactFromScroll";

type MarketingHeaderCompactContextValue = {
  isCompact: boolean;
};

const MarketingHeaderCompactContext = createContext<MarketingHeaderCompactContextValue>({
  isCompact: false,
});

export const useMarketingHeaderCompact = () => useContext(MarketingHeaderCompactContext);

type MarketingStickyHeaderProps = {
  children: ReactNode;
  maxWidth: "720" | "1240";
  compact?: boolean;
  sticky?: boolean;
};

export const MarketingStickyHeader = ({
  children,
  compact = false,
  maxWidth,
  sticky = true,
}: MarketingStickyHeaderProps) => {
  const isCompact = useMarketingHeaderCompactFromScroll(compact);
  const [transitionEnabled, setTransitionEnabled] = useState(false);

  useLayoutEffect(() => {
    if (!compact) {
      return;
    }

    const transitionFrameId = requestAnimationFrame(() => {
      setTransitionEnabled(true);
    });

    return () => {
      cancelAnimationFrame(transitionFrameId);
    };
  }, [compact]);

  const isCompactActive = compact && isCompact;
  const layoutTransition = compact && transitionEnabled && MARKETING_HEADER_LAYOUT_TRANSITION;

  const shellPadding = isCompactActive
    ? MARKETING_HEADER_SHELL_PADDING_COMPACT
    : MARKETING_HEADER_SHELL_PADDING_EXPANDED;

  return (
    <MarketingHeaderCompactContext.Provider value={{ isCompact: isCompactActive }}>
      <header
        className={cn(
          "w-full",
          sticky
            ? "sticky top-0 z-50 bg-[#f7f6f4]/90 backdrop-blur supports-backdrop-filter:bg-[#f7f6f4]/80"
            : "bg-[#f7f6f4]",
          compact && layoutTransition,
          shellPadding,
        )}
        {...(sticky ? { "data-marketing-sticky-header": "" } : {})}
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
