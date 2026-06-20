"use client";

import { useLocale } from "@/shared/lib/i18n";
import { HeaderAuthControl } from "@/widgets/header/HeaderAuthControl";
import { marketingHeaderRowClass } from "@/widgets/header/marketing-layout";
import { MarketingBrandTitle } from "@/widgets/header/MarketingBrandTitle";
import { MarketingStickyHeader } from "@/widgets/header/MarketingStickyHeader";
import { HomeMobileNav } from "@/widgets/mobile-nav/HomeMobileNav";

import { NavLink } from "../ui/NavLink";

const SiteHeaderContent = () => {
  const { t } = useLocale();

  return (
    <div className={marketingHeaderRowClass()}>
      <nav className="relative z-10 hidden flex-1 items-center gap-8 pointer-events-none lg:flex lg:gap-10">
        <NavLink href="#about">{t("homeNavAbout")}</NavLink>
        <NavLink href="#services">{t("homeNavServices")}</NavLink>
        <NavLink href="#examples">{t("homeNavExamples")}</NavLink>
      </nav>
      <div className="relative z-10 flex shrink-0 items-center pointer-events-auto lg:hidden">
        <HomeMobileNav />
      </div>
      <MarketingBrandTitle variant="site" />
      <div className="relative z-10 hidden flex-1 items-center justify-end pointer-events-none lg:flex">
        <div className="pointer-events-auto">
          <HeaderAuthControl />
        </div>
      </div>
    </div>
  );
};

export const SiteHeader = () => {
  return (
    <MarketingStickyHeader compact maxWidth="1240">
      <SiteHeaderContent />
    </MarketingStickyHeader>
  );
};
