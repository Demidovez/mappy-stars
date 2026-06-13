"use client";

import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { logout as logoutRequest, registerAuthSessionBridge, unregisterAuthSessionBridge } from "@/shared/api";
import { getApiBaseUrl } from "@/shared/api/api-base-url";
import { type ApiUser } from "@/shared/api/types";
import { getSupabaseBrowserClient } from "@/shared/supabase/client";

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

    const promise = (async () => {
      const response = await fetch(`${getApiBaseUrl()}/auth/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(response.statusText || "Failed to load profile");
      }

      const user = (await response.json()) as ApiUser;

      return { accessToken, user };
    })();

    profileLoadByTokenRef.current.set(accessToken, promise);

    try {
      return await promise;
    } finally {
      profileLoadByTokenRef.current.delete(accessToken);
    }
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
      refreshSession: async () => {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase.auth.refreshSession();

        if (error || !data.session) {
          throw error ?? new Error("Not authenticated");
        }

        return loadProfileSession(data.session.access_token);
      },
    });

    return () => unregisterAuthSessionBridge();
  }, [loadProfileSession, updateSession]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase.auth.getSession();

        if (error || !data.session) {
          setSession(null);

          return;
        }

        setSession(await loadProfileSession(data.session.access_token));
      } catch {
        setSession(null);
      } finally {
        setIsLoading(false);
      }
    };

    void bootstrap();
  }, [loadProfileSession]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();

    const { data } = supabase.auth.onAuthStateChange((_event, nextSupabaseSession) => {
      if (!nextSupabaseSession) {
        updateSession(null);

        return;
      }

      void loadProfileSession(nextSupabaseSession.access_token)
        .then(updateSession)
        .catch(() => updateSession(null));
    });

    return () => data.subscription.unsubscribe();
  }, [loadProfileSession, updateSession]);

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signInWithPassword(payload);

      if (error) {
        throw error;
      }

      updateSession(await loadProfileSession(data.session.access_token));
    },
    [loadProfileSession, updateSession],
  );

  const register = useCallback(
    async (payload: { email: string; password: string; displayName?: string }) => {
      const supabase = getSupabaseBrowserClient();

      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            display_name: payload.displayName ?? null,
          },
        },
      });

      if (error || !data.session) {
        throw error ?? new Error("Email confirmation is required before sign in");
      }

      updateSession(await loadProfileSession(data.session.access_token));
    },
    [loadProfileSession, updateSession],
  );

  const logout = useCallback(() => {
    const runLogout = async () => {
      const supabase = getSupabaseBrowserClient();

      try {
        await supabase.auth.signOut();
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

    const next = await loadProfileSession(base.accessToken);

    updateSession(next);
  }, [loadProfileSession, updateSession]);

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
