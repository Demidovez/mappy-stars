"use client";

import { marketingBrandTitleClass } from "./marketing-layout";
import { useMarketingHeaderCompact } from "./MarketingStickyHeader";

type MarketingBrandTitleVariant = "auth-desktop" | "auth-mobile" | "site";

type MarketingBrandTitleProps = {
  variant: MarketingBrandTitleVariant;
};

const titleLayoutClass: Record<MarketingBrandTitleVariant, string> = {
  "auth-desktop": "text-center",
  "auth-mobile": "max-w-[calc(100%-5rem)] truncate text-center lg:max-w-none lg:overflow-visible",
  site: "max-w-[calc(100%-4rem)] truncate text-center lg:max-w-none lg:overflow-visible",
};

export const MarketingBrandTitle = ({ variant }: MarketingBrandTitleProps) => {
  const { isCompact } = useMarketingHeaderCompact();

  if (variant === "auth-desktop") {
    return (
      <div className="pointer-events-none absolute inset-0 hidden items-center justify-center overflow-visible lg:flex">
        <p className={marketingBrandTitleClass(isCompact, titleLayoutClass[variant])}>Mappy Stars</p>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-visible">
      <p className={marketingBrandTitleClass(isCompact, titleLayoutClass[variant])}>Mappy Stars</p>
    </div>
  );
};
