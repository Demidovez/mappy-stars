"use client";

import { MarketingStickyHeader } from "@/widgets/header/MarketingStickyHeader";

import { SiteHeaderContent } from "./SiteHeaderContent";

export const SiteHeader = () => {
  return (
    <MarketingStickyHeader compact maxWidth="1240">
      <SiteHeaderContent />
    </MarketingStickyHeader>
  );
};
