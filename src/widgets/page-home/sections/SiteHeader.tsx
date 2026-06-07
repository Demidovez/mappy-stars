import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { HeaderAuthControl } from "@/widgets/header/HeaderAuthControl";
import { HeaderLocaleMenu } from "@/widgets/header/HeaderLocaleMenu";
import { HomeMobileNav } from "@/widgets/mobile-nav/HomeMobileNav";

import { NavLink } from "../ui/NavLink";

export const SiteHeader = () => {
  const { t } = useLocale();
  const { isLoading: authLoading } = useAuth();

  return (
    <header className="relative z-50 mx-auto max-w-[1240px] px-4 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
      <div className="relative flex h-[91px] items-center justify-between gap-4">
        <nav className="hidden flex-1 items-center gap-8 lg:flex lg:gap-10">
          <NavLink href="#about">{t("homeNavAbout")}</NavLink>
          <NavLink href="#services">{t("homeNavServices")}</NavLink>
          <NavLink href="#examples">{t("homeNavExamples")}</NavLink>
        </nav>
        <div className="flex shrink-0 items-center lg:hidden">
          <HomeMobileNav />
        </div>
        <p className="pointer-events-none absolute left-1/2 top-1/2 z-0 max-w-[calc(100%-4rem)] -translate-x-1/2 -translate-y-1/2 truncate text-center text-[28px] font-bold leading-tight tracking-[0.5px] text-[#00373e] lg:max-w-none lg:text-[50px] lg:leading-[91px] lg:capitalize">
          Mappy Stars
        </p>
        <div className="hidden flex-1 items-center justify-end lg:flex">
          {!authLoading ? (
            <div className="flex items-center gap-3">
              <HeaderLocaleMenu />
              <HeaderAuthControl />
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
};
