"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { HeaderAuthControl } from "@/widgets/header/HeaderAuthControl";
import { HeaderLocaleMenu } from "@/widgets/header/HeaderLocaleMenu";
import { marketingHeaderRowClass } from "@/widgets/header/marketing-layout";
import { MarketingBrandTitle } from "@/widgets/header/MarketingBrandTitle";
import { MarketingStickyHeader } from "@/widgets/header/MarketingStickyHeader";

import { mobileBackClass } from "./constants";

const AuthBrandHeaderContent = () => {
  const { t } = useLocale();
  const { authHint, isAuthenticated, isAuthHintReady } = useAuth();
  const showAccountControl = isAuthHintReady && (authHint === "authenticated" || isAuthenticated);

  return (
    <div className={marketingHeaderRowClass()}>
      <div className="relative z-10 hidden flex-1 items-center pointer-events-none lg:flex">
        <Link
          aria-label={t("workspaceRailHomeAriaLabel")}
          className={cn(mobileBackClass, "pointer-events-auto")}
          data-umami-event="nav_home"
          href="/"
        >
          <ArrowLeft className="size-5 shrink-0" strokeWidth={1.75} />
        </Link>
      </div>

      <div className="relative z-10 hidden w-full min-w-0 self-stretch items-center justify-between pointer-events-none max-lg:flex">
        <Link
          aria-label={t("workspaceRailHomeAriaLabel")}
          className={cn(mobileBackClass, "pointer-events-auto")}
          data-umami-event="nav_home"
          href="/"
        >
          <ArrowLeft className="size-5 shrink-0" strokeWidth={1.75} />
        </Link>
        <MarketingBrandTitle variant="auth-mobile" />
        <div className="pointer-events-auto relative z-10 flex shrink-0 items-center gap-1">
          <HeaderLocaleMenu variant="icon" />
          {showAccountControl ? <HeaderAuthControl variant="icon" /> : null}
        </div>
      </div>

      <MarketingBrandTitle variant="auth-desktop" />

      <div className="relative z-10 hidden flex-1 items-center justify-end pointer-events-none lg:flex">
        <div className="pointer-events-auto flex items-center gap-3">
          <HeaderLocaleMenu />
          {showAccountControl ? <HeaderAuthControl /> : null}
        </div>
      </div>
    </div>
  );
};

export const AuthBrandHeader = () => {
  return (
    <MarketingStickyHeader compact maxWidth="1240">
      <AuthBrandHeaderContent />
    </MarketingStickyHeader>
  );
};
