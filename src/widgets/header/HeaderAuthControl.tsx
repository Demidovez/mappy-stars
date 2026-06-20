"use client";

import { LogIn, User } from "lucide-react";
import { useCallback } from "react";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { useAuthModal } from "@/widgets/auth-modal";

import { accountIconClass, accountUserIconClass } from "./header-auth-constants";
import { HeaderAccountMenu } from "./HeaderAccountMenu";
import { marketingHeaderAuthButtonClass, marketingHeaderAuthPlaceholderClass } from "./marketing-layout";
import { useMarketingHeaderCompact } from "./MarketingStickyHeader";

import type { ReactNode } from "react";

type HeaderAuthControlProps = {
  /** `icon`: round icon for guests (narrow header); logged-in stays icon-only. */
  variant?: "default" | "icon";
};

const HeaderAuthPlaceholder = ({ isCompact, variant }: { isCompact: boolean; variant: "default" | "icon" }) => {
  if (variant === "icon") {
    return <div aria-hidden className="size-12 shrink-0" />;
  }

  return <div aria-hidden className={marketingHeaderAuthPlaceholderClass(isCompact)} data-marketing-auth-button="" />;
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

/** Login button or account menu when session exists (or auth hint says authenticated). */
export const HeaderAuthControl = ({ variant = "default" }: HeaderAuthControlProps = {}) => {
  const { authHint, isAuthHintReady, session, logout } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { t } = useLocale();
  const { isCompact } = useMarketingHeaderCompact();

  const handleOpenAuth = useCallback(() => {
    openAuthModal();
  }, [openAuthModal]);

  if (!isAuthHintReady) {
    return <HeaderAuthPlaceholder isCompact={isCompact} variant={variant} />;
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
      <button
        aria-label={t("auth")}
        className={accountIconClass}
        data-umami-event="auth_cta_click"
        data-umami-event-placement="header"
        onClick={handleOpenAuth}
        title={t("auth")}
        type="button"
      >
        <LogIn aria-hidden className={accountUserIconClass} strokeWidth={1.75} />
      </button>
    ) : (
      <button
        className={marketingHeaderAuthButtonClass(isCompact)}
        data-marketing-auth-button=""
        data-umami-event="auth_cta_click"
        data-umami-event-placement="header"
        onClick={handleOpenAuth}
        type="button"
      >
        {t("auth")}
      </button>
    );

  return (
    <HeaderAuthReveal key={session?.user.id ?? authHint} variant={variant}>
      {content}
    </HeaderAuthReveal>
  );
};
