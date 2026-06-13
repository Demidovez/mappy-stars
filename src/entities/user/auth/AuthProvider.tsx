"use client";

import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  login as loginRequest,
  logout as logoutRequest,
  registerAuthSessionBridge,
  register as registerRequest,
  unregisterAuthSessionBridge,
} from "@/shared/api";
import { getApiBaseUrl } from "@/shared/api/api-base-url";
import { type ApiUser } from "@/shared/api/types";
import { getAppwriteAccount } from "@/shared/appwrite/client";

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

  const profileLoadByTokenRef = useRef(new Map<string, Promise<AuthSession>>());

  const loadProfileSession = useCallback(async (accessToken: string): Promise<AuthSession> => {
    const inflight = profileLoadByTokenRef.current.get(accessToken);

    if (inflight) {
      return inflight;
    }

    async function fetchProfileFromToken(token: string): Promise<AuthSession> {
      const response = await fetch(`${getApiBaseUrl()}/auth/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(response.statusText || "Failed to load profile");
      }

      const user = (await response.json()) as ApiUser;

      return { accessToken: token, user };
    }

    const promise = fetchProfileFromToken(accessToken);

    profileLoadByTokenRef.current.set(accessToken, promise);

    try {
      return await promise;
    } finally {
      profileLoadByTokenRef.current.delete(accessToken);
    }
  }, []);

  const createAccessToken = useCallback(async (): Promise<string> => {
    const account = getAppwriteAccount();
    const jwt = await account.createJWT();

    return jwt.jwt;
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
      applySession: (s) => {
        updateSession({
          accessToken: s.accessToken,
          user: s.user,
        });
      },
      clearSession: () => updateSession(null),
      refreshSession: async () => {
        const accessToken = await createAccessToken();

        return loadProfileSession(accessToken);
      },
      whenReady: () => getAuthReady().promise,
    });

    return () => unregisterAuthSessionBridge();
  }, [createAccessToken, getAuthReady, loadProfileSession, updateSession]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const account = getAppwriteAccount();

        await account.get();

        const accessToken = await createAccessToken();

        setSession(await loadProfileSession(accessToken));
      } catch {
        setSession(null);
      } finally {
        setIsLoading(false);
        getAuthReady().resolve();
      }
    };

    void bootstrap();
  }, [createAccessToken, getAuthReady, loadProfileSession]);

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      const account = getAppwriteAccount();
      const pack = await loginRequest(payload);

      await account.createEmailPasswordSession(payload);

      updateSession({ accessToken: pack.accessToken, user: pack.user });
    },
    [updateSession],
  );

  const register = useCallback(
    async (payload: { email: string; password: string; displayName?: string }) => {
      const account = getAppwriteAccount();
      const pack = await registerRequest(payload);

      await account.createEmailPasswordSession({
        email: payload.email,
        password: payload.password,
      });

      updateSession({ accessToken: pack.accessToken, user: pack.user });
    },
    [updateSession],
  );

  const logout = useCallback(() => {
    const runLogout = async () => {
      const account = getAppwriteAccount();

      try {
        await account.deleteSession({ sessionId: "current" });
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

    const accessToken = await createAccessToken();
    const next = await loadProfileSession(accessToken);

    updateSession(next);
  }, [createAccessToken, loadProfileSession, updateSession]);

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
