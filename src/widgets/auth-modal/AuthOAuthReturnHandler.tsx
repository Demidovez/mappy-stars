"use client";

import { useLayoutEffect, useRef } from "react";

import { useAuth } from "@/entities/user";
import {
  consumeAndRunAuthPendingAction,
  isAuthPendingActionId,
  restoreAuthPendingAction,
} from "@/shared/lib/auth-pending-action";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { type AuthStep } from "./auth-form-step";
import { useAuthModal } from "./auth-modal-context";

function readOAuthReturnParams(): null | {
  authError?: string;
  authOutcome?: string;
  nameUpdated?: boolean;
  pendingAction?: string;
} {
  if (typeof window === "undefined") {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  const authError = params.get("authError") ?? undefined;
  const authOutcome = params.get("authOutcome") ?? undefined;
  const pendingAction = params.get("pendingAction") ?? undefined;

  if (!authError && !authOutcome && !pendingAction) {
    return null;
  }

  return {
    authError,
    authOutcome,
    nameUpdated: params.get("nameUpdated") === "1",
    pendingAction,
  };
}

function clearOAuthReturnParams(): void {
  const url = new URL(window.location.href);

  url.searchParams.delete("authError");
  url.searchParams.delete("authOutcome");
  url.searchParams.delete("nameUpdated");
  url.searchParams.delete("pendingAction");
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
  const oauthParamsRef = useRef<null | OAuthReturnParams>(null);

  useLayoutEffect(() => {
    if (isLoading || handledRef.current) {
      return;
    }

    const params = oauthParamsRef.current ?? readOAuthReturnParams();

    if (!params) {
      return;
    }

    oauthParamsRef.current = params;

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
      openAuthModal({
        initialStep: action.initialStep,
        ...(params.pendingAction && isAuthPendingActionId(params.pendingAction)
          ? { pendingAction: params.pendingAction }
          : {}),
      });

      return;
    }

    restoreAuthPendingAction(params.pendingAction);
    void consumeAndRunAuthPendingAction();
  }, [isAuthenticated, isLoading, openAuthModal, session, t]);

  return null;
};
