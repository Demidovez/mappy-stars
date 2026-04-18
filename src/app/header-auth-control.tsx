"use client";

import { User } from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";

/** Login link or account shortcut (user icon) when session exists. */
export function HeaderAuthControl() {
  const { isAuthenticated, isLoading, session } = useAuth();
  const { t } = useLocale();

  if (isLoading) {
    return (
      <div
        className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-white/60 shadow-sm"
        aria-busy="true"
        aria-label={t("homeAriaLoading")}
      />
    );
  }

  if (isAuthenticated && session) {
    const user = session.user;
    const label = user.displayName?.trim() || user.email;

    return (
      <Link
        href="/projects"
        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#00373e] shadow-sm transition-colors duration-200 ease-out hover:bg-[#f4f4f2]"
        aria-label={`${t("homeAriaAccount")}: ${label}`}
        title={label}
      >
        <User className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      </Link>
    );
  }

  return (
    <Link
      href="/auth"
      className="inline-flex h-[48px] min-w-[120px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-white px-8 text-[18px] font-semibold tracking-[0.5px] text-[#00373e] shadow-sm transition-colors duration-200 ease-out hover:bg-[#f4f4f2]"
    >
      {t("auth")}
    </Link>
  );
}
