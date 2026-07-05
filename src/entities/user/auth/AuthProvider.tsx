"use client";

import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { registerAuthSessionBridge, unregisterAuthSessionBridge } from "@/shared/api/auth-bridge";
import {
  completeProfileName as completeProfileNameRequest,
  getBillingState,
  logout as logoutRequest,
  refreshAuth,
  sendOtp as sendOtpRequest,
  verifyOtp as verifyOtpRequest,
} from "@/shared/api/client";
import { type ApiUser, type AuthResponse } from "@/shared/api/types";
import { type AuthHint, readAuthHint, writeAuthHint } from "@/shared/lib/auth-hint";
import { clearAuthenticatedQueryCache } from "@/shared/lib/clear-authenticated-query-cache";
import { queryKeys } from "@/shared/lib/query-keys";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { AuthContext } from "./auth-context";
import { type AuthContextValue, type AuthSession, type BillingBaseline, type BillingSnapshot } from "./auth-types";

const PROFILE_SYNC_FIELDS = [
  "avatarColor",
  "avatarUrl",
  "credits",
  "emailVerified",
  "subscriptionTier",
  "displayName",
  "email",
  "promoCodeActivatedAt",
] as const;

function syncAuthHint(hint: AuthHint, setAuthHint: (hint: AuthHint) => void): void {
  writeAuthHint(hint);
  setAuthHint(hint);
}

function userProfileFieldsEqual(left: ApiUser, right: ApiUser): boolean {
  return PROFILE_SYNC_FIELDS.every((field) => left[field] === right[field]);
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Always "guest" until localStorage is read in useLayoutEffect (SSR-safe).
  const [authHint, setAuthHint] = useState<AuthHint>("guest");
  const [isAuthHintReady, setIsAuthHintReady] = useState(false);
  const sessionRef = useRef(session);

  useLayoutEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useLayoutEffect(() => {
    queueMicrotask(() => {
      setAuthHint(readAuthHint());
      setIsAuthHintReady(true);
    });
  }, []);

  const updateSession = useCallback((nextSession: AuthSession | null) => {
    sessionRef.current = nextSession;
    setSession(nextSession);
  }, []);

  const getSessionSync = useCallback((): AuthSession | null => sessionRef.current, []);

  const applyBillingSnapshot = useCallback(
    (snapshot: BillingSnapshot) => {
      const base = sessionRef.current;

      if (!base) {
        return;
      }

      if (base.user.credits === snapshot.credits && base.user.subscriptionTier === snapshot.subscriptionTier) {
        return;
      }

      updateSession({
        ...base,
        user: {
          ...base.user,
          credits: snapshot.credits,
          subscriptionTier: snapshot.subscriptionTier,
        },
      });
    },
    [updateSession],
  );

  const toSession = useCallback((pack: AuthResponse): AuthSession => {
    return { accessToken: pack.accessToken, user: pack.user };
  }, []);

  type AuthReady = {
    promise: Promise<void>;
    resolve: () => void;
  };

  const authReadyRef = useRef<AuthReady | null>(null);

  const getAuthReady = useCallback((): AuthReady => {
    if (authReadyRef.current) {
      return authReadyRef.current;
    }

    let resolveReady!: () => void;

    const ready: AuthReady = {
      promise: new Promise<void>((resolve) => {
        resolveReady = resolve;
      }),
      resolve: () => resolveReady(),
    };

    authReadyRef.current = ready;

    return ready;
  }, []);

  useLayoutEffect(() => {
    registerAuthSessionBridge({
      applySession: (nextSession) => {
        updateSession(nextSession);
      },
      clearSession: () => {
        updateSession(null);
        syncAuthHint("guest", setAuthHint);
      },
      getSession: () => sessionRef.current,
      refreshSession: async () => toSession(await refreshAuth()),
      whenReady: () => getAuthReady().promise,
    });

    return () => unregisterAuthSessionBridge();
  }, [getAuthReady, toSession, updateSession]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const nextSession = toSession(await refreshAuth());

        setSession(nextSession);
        syncAuthHint("authenticated", setAuthHint);
      } catch {
        setSession(null);
        syncAuthHint("guest", setAuthHint);
      } finally {
        setIsLoading(false);
        getAuthReady().resolve();
      }
    };

    void bootstrap();
  }, [getAuthReady, toSession]);

  useEffect(() => {
    if (isLoading || authHint !== "authenticated" || session) {
      return;
    }

    let cancelled = false;

    const recoverSession = async () => {
      try {
        const nextSession = toSession(await refreshAuth());

        if (!cancelled) {
          updateSession(nextSession);
        }
      } catch {
        if (!cancelled) {
          syncAuthHint("guest", setAuthHint);
          updateSession(null);
        }
      }
    };

    void recoverSession();

    return () => {
      cancelled = true;
    };
  }, [authHint, isLoading, session, toSession, updateSession]);

  const sendOtp = useCallback(async (payload: { email: string; userId?: string }) => {
    return sendOtpRequest(payload);
  }, []);

  const verifyOtp = useCallback(
    async (payload: {
      intent: "login" | "register";
      otp: string;
      userId: string;
      firstName?: string;
      lastName?: string;
    }) => {
      const pack = await verifyOtpRequest(payload);

      updateSession(toSession(pack));
      syncAuthHint("authenticated", setAuthHint);
      getAuthReady().resolve();

      return pack;
    },
    [getAuthReady, toSession, updateSession],
  );

  const completeProfileName = useCallback(
    async (payload: { firstName: string; lastName: string }) => {
      const response: { user: ApiUser } = await completeProfileNameRequest(payload);
      const base = sessionRef.current;

      if (!base) {
        return;
      }

      updateSession({
        ...base,
        user: {
          ...base.user,
          displayName: response.user.displayName,
        },
      });
    },
    [updateSession],
  );

  const establishSession = useCallback(
    (pack: AuthResponse) => {
      updateSession(toSession(pack));
      syncAuthHint("authenticated", setAuthHint);
      getAuthReady().resolve();
    },
    [getAuthReady, toSession, updateSession],
  );

  const logout = useCallback(() => {
    trackUmamiEvent("auth_logout");
    syncAuthHint("guest", setAuthHint);
    clearAuthenticatedQueryCache(queryClient);

    const runLogout = async () => {
      try {
        await logoutRequest();
      } catch {
        /* ignore network errors; always clear local session */
      }

      updateSession(null);
    };

    void runLogout();
  }, [queryClient, updateSession]);

  const refreshProfile = useCallback(async () => {
    const base = sessionRef.current;

    if (!base) {
      return;
    }

    const next = toSession(await refreshAuth());

    if (userProfileFieldsEqual(base.user, next.user)) {
      if (next.accessToken !== base.accessToken) {
        updateSession({ ...base, accessToken: next.accessToken });
      }

      return;
    }

    updateSession(next);
  }, [toSession, updateSession]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted || !sessionRef.current) {
        return;
      }

      void refreshProfile().catch(() => undefined);
    };

    window.addEventListener("pageshow", onPageShow);

    return () => window.removeEventListener("pageshow", onPageShow);
  }, [refreshProfile]);

  const syncBillingState = useCallback(
    async (baseline: BillingBaseline): Promise<boolean> => {
      if (sessionRef.current?.user.id !== baseline.userId) {
        return true;
      }

      const billing = await getBillingState();

      queryClient.setQueryData(queryKeys.billingState, billing);

      if (sessionRef.current.user.id !== baseline.userId) {
        return true;
      }

      const fulfilled = billing.credits !== baseline.credits || billing.currentTier !== baseline.currentTier;

      applyBillingSnapshot({
        credits: billing.credits,
        subscriptionTier: billing.currentTier as AuthSession["user"]["subscriptionTier"],
      });

      return fulfilled;
    },
    [applyBillingSnapshot, queryClient],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      applyBillingSnapshot,
      authHint,
      completeProfileName,
      establishSession,
      getSessionSync,
      isAuthenticated: Boolean(session),
      isAuthHintReady,
      isLoading,
      logout,
      refreshProfile,
      sendOtp,
      session,
      syncBillingState,
      verifyOtp,
    }),
    [
      applyBillingSnapshot,
      authHint,
      completeProfileName,
      establishSession,
      getSessionSync,
      isAuthHintReady,
      isLoading,
      logout,
      refreshProfile,
      sendOtp,
      session,
      syncBillingState,
      verifyOtp,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
