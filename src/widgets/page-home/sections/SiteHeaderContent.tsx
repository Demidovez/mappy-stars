"use client";

import { HeaderAuthControl } from "@/widgets/header/HeaderAuthControl";
import { marketingHeaderRowClass } from "@/widgets/header/marketing-layout";
import { MarketingBrandTitle } from "@/widgets/header/MarketingBrandTitle";
import { HomeMobileNav } from "@/widgets/mobile-nav/HomeMobileNav";

import { NavLink } from "../ui/NavLink";

export const SiteHeaderContent = () => {
  return (
    <div className={marketingHeaderRowClass()}>
      <nav className="relative z-10 hidden flex-1 items-center gap-8 pointer-events-none lg:flex lg:gap-10">
        <NavLink href="#about">About</NavLink>
        <NavLink href="#services">Pricing</NavLink>
        <NavLink href="#examples">Examples</NavLink>
      </nav>
      <div className="relative z-10 flex shrink-0 items-center pointer-events-auto lg:hidden">
        <HomeMobileNav />
      </div>
      <MarketingBrandTitle variant="site" />
      <div className="relative z-10 flex shrink-0 items-center justify-end pointer-events-auto lg:flex-1">
        <HeaderAuthControl />
      </div>
    </div>
  );
};
