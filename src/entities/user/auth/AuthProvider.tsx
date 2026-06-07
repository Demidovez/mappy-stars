"use client";

import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  ApiRequestError,
  getJwtExpirySeconds,
  getProfile,
  login as loginRequest,
  logout as logoutRequest,
  redeemPromoCode as redeemPromoCodeRequest,
  refreshSessionSingleFlight,
  registerAuthSessionBridge,
  register as registerRequest,
  unregisterAuthSessionBridge,
} from "@/shared/api";

import { AuthContext } from "./auth-context";
import { parseStoredSession, persistSession, refreshWithLegacyFallback, SESSION_KEY, toSession } from "./auth-session";
import { type AuthContextValue, type AuthSession } from "./auth-types";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const sessionRef = useRef(session);

  sessionRef.current = session;

  const updateSession = useCallback((nextSession: AuthSession | null) => {
    setSession(nextSession);
    persistSession(nextSession);
  }, []);

  useLayoutEffect(() => {
    registerAuthSessionBridge({
      getSession: () => sessionRef.current,
      applySession: (s) => {
        updateSession({
          accessToken: s.accessToken,
          user: s.user,
        });
      },
      clearSession: () => updateSession(null),
    });

    return () => unregisterAuthSessionBridge();
  }, [updateSession]);

  useEffect(() => {
    const bootstrap = async () => {
      const raw = window.localStorage.getItem(SESSION_KEY);

      let fallback: AuthSession | null = null;
      let legacyRefresh: string | undefined;

      if (raw) {
        const parsed = parseStoredSession(raw);

        if (!parsed) {
          persistSession(null);
          setIsLoading(false);

          return;
        }

        fallback = parsed.fallback;
        legacyRefresh = parsed.legacyRefresh;
      }

      try {
        const refreshed = await refreshWithLegacyFallback(legacyRefresh);
        const nextSession = toSession(refreshed);

        setSession(nextSession);
        persistSession(nextSession);
      } catch (e) {
        if (e instanceof ApiRequestError && e.status === 401) {
          persistSession(null);
          setSession(null);
        } else if (fallback) {
          setSession(fallback);
        }
      } finally {
        setIsLoading(false);
      }
    };

    void bootstrap();
  }, []);

  useEffect(() => {
    if (!session?.accessToken) {
      return;
    }

    const exp = getJwtExpirySeconds(session.accessToken);

    if (!exp) {
      return;
    }

    const msUntilRefresh = exp * 1000 - Date.now() - 120_000;

    if (msUntilRefresh <= 0) {
      void refreshSessionSingleFlight().catch(() => {});

      return;
    }

    const id = window.setTimeout(() => {
      void refreshSessionSingleFlight().catch(() => {});
    }, msUntilRefresh);

    return () => window.clearTimeout(id);
  }, [session?.accessToken]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== "visible") {
        return;
      }

      const current = sessionRef.current;

      if (!current?.accessToken) {
        return;
      }

      const exp = getJwtExpirySeconds(current.accessToken);

      if (!exp) {
        return;
      }

      if (exp * 1000 < Date.now() + 60_000) {
        void refreshSessionSingleFlight().catch(() => {});
      }
    };

    document.addEventListener("visibilitychange", onVisibility);

    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      const response = await loginRequest(payload);

      updateSession(toSession(response));
    },
    [updateSession],
  );

  const register = useCallback(
    async (payload: { email: string; password: string; displayName?: string }) => {
      const response = await registerRequest(payload);

      updateSession(toSession(response));
    },
    [updateSession],
  );

  const logout = useCallback(() => {
    const runLogout = async () => {
      try {
        await logoutRequest();
      } catch {
        /* ignore network errors; always clear local session */
      }

      updateSession(null);
    };

    void runLogout();
  }, [updateSession]);

  const redeemPromoCode = useCallback(
    async (code: string) => {
      if (!sessionRef.current) {
        throw new Error("You need to sign in first");
      }

      await redeemPromoCodeRequest(code);

      const user = await getProfile();
      const base = sessionRef.current;

      // The session ref can be cleared (e.g. logout) during the awaits above;
      // TS keeps the earlier non-null narrowing, so re-check is necessary.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!base) {
        throw new Error("You need to sign in first");
      }

      updateSession({
        ...base,
        user,
      });
    },
    [updateSession],
  );

  const refreshProfile = useCallback(async () => {
    const base = sessionRef.current;

    if (!base) {
      return;
    }

    const user = await getProfile();

    updateSession({
      ...base,
      user,
    });
  }, [updateSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isLoading,
      isAuthenticated: Boolean(session),
      login,
      register,
      logout,
      redeemPromoCode,
      refreshProfile,
    }),
    [session, isLoading, login, register, logout, redeemPromoCode, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
