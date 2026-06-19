import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { HeaderAuthControl } from "@/widgets/header/HeaderAuthControl";
import { HeaderLocaleMenu } from "@/widgets/header/HeaderLocaleMenu";

import { mobileBackClass } from "./constants";

export const AuthBrandHeader = () => {
  const { t } = useLocale();
  const { authHint, isAuthenticated, isAuthHintReady } = useAuth();
  const showAccountControl = isAuthHintReady && (authHint === "authenticated" || isAuthenticated);

  return (
    <header className="relative z-50 mx-auto max-w-[1240px] px-4 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
      <div className="relative flex h-[91px] items-center justify-between gap-4">
        <div className="hidden flex-1 items-center lg:flex">
          <Link
            aria-label={t("workspaceRailHomeAriaLabel")}
            className={mobileBackClass}
            data-umami-event="nav_home"
            href="/"
          >
            <ArrowLeft className="size-5 shrink-0" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="hidden w-full min-w-0 items-center justify-between max-lg:flex">
          <Link
            aria-label={t("workspaceRailHomeAriaLabel")}
            className={mobileBackClass}
            data-umami-event="nav_home"
            href="/"
          >
            <ArrowLeft className="size-5 shrink-0" strokeWidth={1.75} />
          </Link>
          <p className="pointer-events-none absolute left-1/2 top-1/2 max-w-[calc(100%-5rem)] -translate-x-1/2 -translate-y-1/2 truncate text-center text-[28px] font-bold tracking-[0.5px] text-[#00373e]">
            Mappy Stars
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <HeaderLocaleMenu variant="icon" />
            {showAccountControl ? <HeaderAuthControl variant="icon" /> : null}
          </div>
        </div>

        <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
          <p className="text-center text-[40px] font-bold capitalize leading-[91px] tracking-[0.5px] text-[#00373e] lg:text-[50px]">
            Mappy Stars
          </p>
        </div>

        <div className="hidden flex-1 items-center justify-end lg:flex">
          <div className="flex items-center gap-3">
            <HeaderLocaleMenu />
            {showAccountControl ? <HeaderAuthControl /> : null}
          </div>
        </div>
      </div>
    </header>
  );
};
