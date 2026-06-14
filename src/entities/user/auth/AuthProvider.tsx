"use client";

import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { registerAuthSessionBridge, unregisterAuthSessionBridge } from "@/shared/api/auth-bridge";
import {
  login as loginRequest,
  logout as logoutRequest,
  refreshAuth,
  register as registerRequest,
} from "@/shared/api/client";
import { type AuthResponse } from "@/shared/api/types";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { AuthContext } from "./auth-context";
import { type AuthContextValue, type AuthSession } from "./auth-types";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const sessionRef = useRef(session);

  sessionRef.current = session;

  const updateSession = useCallback((nextSession: AuthSession | null) => {
    setSession(nextSession);
  }, []);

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

  getAuthReady();

  useLayoutEffect(() => {
    registerAuthSessionBridge({
      getSession: () => sessionRef.current,
      applySession: (nextSession) => {
        updateSession(nextSession);
      },
      clearSession: () => updateSession(null),
      refreshSession: async () => toSession(await refreshAuth()),
      whenReady: () => getAuthReady().promise,
    });

    return () => unregisterAuthSessionBridge();
  }, [getAuthReady, toSession, updateSession]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        setSession(toSession(await refreshAuth()));
      } catch {
        setSession(null);
      } finally {
        setIsLoading(false);
        getAuthReady().resolve();
      }
    };

    void bootstrap();
  }, [getAuthReady, toSession]);

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      updateSession(toSession(await loginRequest(payload)));
    },
    [toSession, updateSession],
  );

  const register = useCallback(
    async (payload: { email: string; password: string; displayName?: string }) => {
      updateSession(toSession(await registerRequest(payload)));
    },
    [toSession, updateSession],
  );

  const logout = useCallback(() => {
    trackUmamiEvent("auth_logout");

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

  const refreshProfile = useCallback(async () => {
    const base = sessionRef.current;

    if (!base) {
      return;
    }

    updateSession(toSession(await refreshAuth()));
  }, [toSession, updateSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isLoading,
      isAuthenticated: Boolean(session),
      login,
      register,
      logout,
      refreshProfile,
    }),
    [session, isLoading, login, register, logout, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
