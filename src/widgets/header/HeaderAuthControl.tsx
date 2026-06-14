"use client";

import { LogIn, User } from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

const accountChipClass =
  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#00373e] shadow-sm transition-colors duration-200 ease-out hover:bg-[#f4f4f2]";

const iconPlainClass =
  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[#00373e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00373e]/25";

type HeaderAuthControlProps = {
  /** `icon`: round icon for guests (narrow header); logged-in stays icon-only. */
  variant?: "default" | "icon";
};

/** Login link or account shortcut (user icon) when session exists. */
export const HeaderAuthControl = ({ variant = "default" }: HeaderAuthControlProps = {}) => {
  const { isAuthenticated, isLoading, session } = useAuth();
  const { t } = useLocale();

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label={t("homeAriaLoading")}
        className={cn(
          "h-12 w-12 shrink-0 animate-pulse rounded-full",
          variant === "icon" ? "bg-[#00373e]/10" : "bg-white/60 shadow-sm",
        )}
      />
    );
  }

  if (isAuthenticated && session) {
    const user = session.user;
    const label = user.displayName?.trim() || user.email;

    return (
      <Link
        aria-label={`${t("homeAriaAccount")}: ${label}`}
        className={variant === "icon" ? iconPlainClass : accountChipClass}
        data-umami-event="account_click"
        href="/projects"
        title={label}
      >
        <User aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
      </Link>
    );
  }

  if (variant === "icon") {
    return (
      <Link
        aria-label={t("auth")}
        className={iconPlainClass}
        data-umami-event="auth_cta_click"
        data-umami-event-placement="header"
        href="/auth"
        title={t("auth")}
      >
        <LogIn aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
      </Link>
    );
  }

  return (
    <Link
      className="inline-flex h-[48px] min-w-[120px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-white px-8 text-[18px] font-semibold tracking-[0.5px] text-[#00373e] shadow-sm transition-colors duration-200 ease-out hover:bg-[#f4f4f2]"
      data-umami-event="auth_cta_click"
      data-umami-event-placement="header"
      href="/auth"
    >
      {t("auth")}
    </Link>
  );
};
