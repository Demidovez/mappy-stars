"use client";

import { LogIn } from "lucide-react";
import { useCallback } from "react";

import { useAuth } from "@/entities/user";
import { useAuthModal } from "@/widgets/auth-modal";
import { useMarketingHeaderCompact } from "@/widgets/header/useMarketingHeaderCompact";

import { accountIconClass, accountUserIconClass } from "./header-auth-constants";
import { HeaderAccountMenu } from "./HeaderAccountMenu";
import { HeaderAuthPlaceholder } from "./HeaderAuthPlaceholder";
import { HeaderAuthReveal } from "./HeaderAuthReveal";
import { marketingHeaderAuthButtonClass } from "./marketing-layout";

type HeaderAuthControlProps = {
  /** `icon`: round icon for guests (narrow header); logged-in stays icon-only. */
  variant?: "default" | "icon";
};

/** Login button or account menu when session exists (or auth hint says authenticated). */
export const HeaderAuthControl = ({ variant = "default" }: HeaderAuthControlProps = {}) => {
  const { authHint, isAuthHintReady, isLoading, session, logout } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { isCompact } = useMarketingHeaderCompact();

  const handleOpenAuth = useCallback(() => {
    openAuthModal();
  }, [openAuthModal]);

  if (!isAuthHintReady || (isLoading && authHint === "authenticated")) {
    return <HeaderAuthPlaceholder isCompact={isCompact} variant={variant} />;
  }

  const content =
    authHint === "authenticated" && session ? (
      <HeaderAccountMenu onLogout={logout} user={session.user} />
    ) : variant === "icon" ? (
      <button
        aria-label="Sign in"
        className={accountIconClass}
        data-umami-event="auth_cta_click"
        data-umami-event-placement="header"
        onClick={handleOpenAuth}
        title="Sign in"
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
        Sign in
      </button>
    );

  return (
    <HeaderAuthReveal key={authHint} variant={variant}>
      {content}
    </HeaderAuthReveal>
  );
};
