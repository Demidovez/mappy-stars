"use client";

import { scrollToPageTop } from "@/shared/lib/scroll-to-page-hash";
import { cn } from "@/shared/lib/utils";
import { useMarketingHeaderCompact } from "@/widgets/header/useMarketingHeaderCompact";

import { marketingBrandTitleClass } from "./marketing-layout";

type MarketingBrandTitleVariant = "auth-desktop" | "auth-mobile" | "site";

type MarketingBrandTitleProps = {
  variant: MarketingBrandTitleVariant;
};

const titleLayoutClass: Record<MarketingBrandTitleVariant, string> = {
  "auth-desktop": "text-center",
  "auth-mobile": "max-w-[calc(100%-5rem)] truncate text-center lg:max-w-none lg:overflow-visible",
  site: "max-w-[calc(100%-12rem)] truncate text-center lg:max-w-none lg:overflow-visible",
};

export const MarketingBrandTitle = ({ variant }: MarketingBrandTitleProps) => {
  const { isCompact } = useMarketingHeaderCompact();

  if (variant === "auth-desktop") {
    return (
      <div className="pointer-events-none absolute inset-0 hidden items-center justify-center overflow-visible lg:flex">
        <p className={marketingBrandTitleClass(isCompact, titleLayoutClass[variant])} data-marketing-brand-title="">
          Mappy Stars
        </p>
      </div>
    );
  }

  if (variant === "auth-mobile") {
    return (
      <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-visible">
        <p className={marketingBrandTitleClass(isCompact, titleLayoutClass[variant])} data-marketing-brand-title="">
          Mappy Stars
        </p>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-visible">
      <button
        aria-label="Mappy Stars"
        className={cn(
          marketingBrandTitleClass(isCompact, titleLayoutClass[variant]),
          "pointer-events-auto inline-flex min-h-full cursor-pointer items-center border-0 bg-transparent px-2 py-1",
        )}
        data-marketing-brand-title=""
        data-umami-event="logo_click"
        data-umami-event-placement="header"
        onClick={scrollToPageTop}
        type="button"
      >
        Mappy Stars
      </button>
    </div>
  );
};
