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

type OAuthReturnParams = NonNullable<ReturnType<typeof readOAuthReturnParams>>;

export type OAuthReturnAction =
  | { type: "show-error"; authErrorKey?: string }
  | { type: "show-success"; initialStep?: AuthStep }
  | { type: "wait-for-session" };

export function resolveOAuthReturnAction(
  params: OAuthReturnParams,
  context: { hasSession: boolean; isAuthenticated: boolean },
): OAuthReturnAction {
  if (params.authError) {
    return { type: "show-error", authErrorKey: resolveAuthErrorKey(params.authError) };
  }

  if (!context.isAuthenticated || !context.hasSession) {
    return { type: "wait-for-session" };
  }

  return { type: "show-success", initialStep: resolveInitialStep(params.authOutcome) };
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

    const action = resolveOAuthReturnAction(params, {
      isAuthenticated,
      hasSession: Boolean(session),
    });

    if (action.type === "wait-for-session") {
      return;
    }

    handledRef.current = true;
    clearOAuthReturnParams();

    if (action.type === "show-error") {
      trackUmamiEvent("auth_oauth_failed");
      openAuthModal({
        initialError: action.authErrorKey ? t(action.authErrorKey) : t("authOAuthFailed"),
        initialStep: "credentials",
      });

      return;
    }

    trackUmamiEvent("auth_oauth_success");

    if (action.initialStep) {
      openAuthModal({ initialStep: action.initialStep });
    }
  }, [isAuthenticated, isLoading, openAuthModal, session, t]);

  return null;
};
