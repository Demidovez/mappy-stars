"use client";

import { useEffect, useRef } from "react";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { type AuthStep } from "./auth-form-step";
import { useAuthModal } from "./auth-modal-context";

function readOAuthReturnParams(): null | {
  authError?: string;
  authOutcome?: string;
  nameUpdated?: boolean;
} {
  if (typeof window === "undefined") {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  const authError = params.get("authError") ?? undefined;
  const authOutcome = params.get("authOutcome") ?? undefined;

  if (!authError && !authOutcome) {
    return null;
  }

  return {
    authError,
    authOutcome,
    nameUpdated: params.get("nameUpdated") === "1",
  };
}

function clearOAuthReturnParams(): void {
  const url = new URL(window.location.href);

  url.searchParams.delete("authError");
  url.searchParams.delete("authOutcome");
  url.searchParams.delete("nameUpdated");
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
}

function resolveInitialStep(authOutcome?: string): AuthStep | undefined {
  if (authOutcome === "needsProfileName") {
    return "profileName";
  }

  if (authOutcome === "existingAccount") {
    return "existingAccountNotice";
  }

  return undefined;
}

function resolveAuthErrorKey(authError?: string): string | undefined {
  if (authError === "oauth_failed") {
    return "authOAuthFailed";
  }

  if (authError === "account_email_linked") {
    return "apiErrorAccountEmailLinked";
  }

  return undefined;
}

export const AuthOAuthReturnHandler = () => {
  const { isAuthenticated, isLoading, session } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { t } = useLocale();
  const handledRef = useRef(false);

  useEffect(() => {
    if (isLoading || handledRef.current) {
      return;
    }

    const params = readOAuthReturnParams();

    if (!params) {
      return;
    }

    handledRef.current = true;
    clearOAuthReturnParams();

    const initialStep = resolveInitialStep(params.authOutcome);
    const authErrorKey = resolveAuthErrorKey(params.authError);

    if (params.authError) {
      trackUmamiEvent("auth_oauth_failed");
      openAuthModal({
        initialError: authErrorKey ? t(authErrorKey) : t("authOAuthFailed"),
        initialStep: "credentials",
      });

      return;
    }

    if (!isAuthenticated || !session) {
      return;
    }

    trackUmamiEvent("auth_oauth_success");

    if (initialStep) {
      openAuthModal({ initialStep });
    }
  }, [isAuthenticated, isLoading, openAuthModal, session, t]);

  return null;
};
