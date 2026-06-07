"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ApiRequestError,
  type ApiUser,
  type AuthResponse,
  getJwtExpirySeconds,
  getProfile,
  login as loginRequest,
  logout as logoutRequest,
  redeemPromoCode as redeemPromoCodeRequest,
  refreshSession,
  refreshSessionSingleFlight,
  refreshSessionWithLegacyToken,
  registerAuthSessionBridge,
  register as registerRequest,
  unregisterAuthSessionBridge,
} from "@/shared/api";

interface AuthSession {
  accessToken: string;
  user: ApiUser;
}

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  session: AuthSession | null;
  login: (payload: { email: string; password: string }) => Promise<void>;
  logout: () => void;
  redeemPromoCode: (code: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  register: (payload: { email: string; password: string; displayName?: string }) => Promise<void>;
}

const SESSION_KEY = "mappy-stars-session";
const AuthContext = createContext<AuthContextValue | null>(null);

function persistSession(session: AuthSession | null) {
  if (typeof window === "undefined") return;

  if (!session) {
    window.localStorage.removeItem(SESSION_KEY);

    return;
  }

  window.localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      accessToken: session.accessToken,
      user: session.user,
    }),
  );
}

function toSession(response: AuthResponse): AuthSession {
  return {
    accessToken: response.accessToken,
    user: response.user,
  };
}

/** Parses a persisted session blob; returns null when the stored JSON is unusable. */
function parseStoredSession(raw: string): null | { fallback: AuthSession; legacyRefresh: string | undefined } {
  try {
    const parsed = JSON.parse(raw) as AuthSession & { refreshToken?: string };
    const rt = (parsed as { refreshToken?: string }).refreshToken;

    return {
      fallback: { accessToken: parsed.accessToken, user: parsed.user },
      legacyRefresh: typeof rt === "string" && rt.trim() ? rt.trim() : undefined,
    };
  } catch {
    return null;
  }
}

/** Refreshes the session, falling back to a legacy refresh token on a 401. */
async function refreshWithLegacyFallback(legacyRefresh: string | undefined): Promise<AuthResponse> {
  try {
    return await refreshSession();
  } catch (e) {
    if (legacyRefresh && e instanceof ApiRequestError && e.status === 401) {
      return await refreshSessionWithLegacyToken(legacyRefresh);
    }

    throw e;
  }
}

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

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
