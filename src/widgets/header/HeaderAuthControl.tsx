"use client";

import { LogIn, User } from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

import { accountIconClass, accountUserIconClass } from "./header-auth-constants";
import { HeaderAccountMenu } from "./HeaderAccountMenu";

import type { ReactNode } from "react";

type HeaderAuthControlProps = {
  /** `icon`: round icon for guests (narrow header); logged-in stays icon-only. */
  variant?: "default" | "icon";
};

const HeaderAuthPlaceholder = ({ variant }: { variant: "default" | "icon" }) => {
  if (variant === "icon") {
    return <div aria-hidden className="size-12 shrink-0" />;
  }

  return <div aria-hidden className="inline-flex h-[48px] min-w-[120px] shrink-0" />;
};

const HeaderAuthReveal = ({ children, variant }: { children: ReactNode; variant: "default" | "icon" }) => (
  <div
    className={cn(
      "inline-flex shrink-0 animate-in fade-in-0 zoom-in-95 duration-300 ease-out motion-reduce:animate-none",
      variant === "icon" && "origin-center",
    )}
  >
    {children}
  </div>
);

/** Login link or account menu when session exists (or auth hint says authenticated). */
export const HeaderAuthControl = ({ variant = "default" }: HeaderAuthControlProps = {}) => {
  const { authHint, isAuthHintReady, session, logout } = useAuth();
  const { t } = useLocale();

  if (!isAuthHintReady) {
    return <HeaderAuthPlaceholder variant={variant} />;
  }

  const content =
    authHint === "authenticated" ? (
      session ? (
        <HeaderAccountMenu onLogout={logout} user={session.user} />
      ) : (
        <button aria-busy="true" aria-label={t("homeAriaLoading")} className={accountIconClass} type="button">
          <User aria-hidden className={accountUserIconClass} strokeWidth={1.75} />
        </button>
      )
    ) : variant === "icon" ? (
      <Link
        aria-label={t("auth")}
        className={accountIconClass}
        data-umami-event="auth_cta_click"
        data-umami-event-placement="header"
        href="/auth"
        title={t("auth")}
      >
        <LogIn aria-hidden className={accountUserIconClass} strokeWidth={1.75} />
      </Link>
    ) : (
      <Link
        className="inline-flex h-[48px] min-w-[120px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-white px-8 text-[18px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#f4f4f2]"
        data-umami-event="auth_cta_click"
        data-umami-event-placement="header"
        href="/auth"
      >
        {t("auth")}
      </Link>
    );

  return (
    <HeaderAuthReveal key={session?.user.id ?? authHint} variant={variant}>
      {content}
    </HeaderAuthReveal>
  );
};
