"use client";

import { createContext } from "react";

type MarketingHeaderCompactContextValue = {
  isCompact: boolean;
};

export const MarketingHeaderCompactContext = createContext<MarketingHeaderCompactContextValue>({
  isCompact: false,
});
