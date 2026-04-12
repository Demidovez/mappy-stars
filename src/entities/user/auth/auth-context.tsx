"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  ApiRequestError,
  getJwtExpirySeconds,
  getProfile,
  login as loginRequest,
  redeemPromoCode as redeemPromoCodeRequest,
  refreshSession,
  register as registerRequest,
  registerAuthSessionBridge,
  unregisterAuthSessionBridge,
  refreshSessionSingleFlight,
  type ApiUser,
  type AuthResponse,
} from "@/shared/api";

interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: ApiUser;
}

interface AuthContextValue {
  session: AuthSession | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: { email: string; password: string }) => Promise<void>;
  register: (payload: {
    email: string;
    password: string;
    displayName?: string;
  }) => Promise<void>;
  logout: () => void;
  redeemPromoCode: (code: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const SESSION_KEY = "mappy-stars-session";
const AuthContext = createContext<AuthContextValue | null>(null);

function persistSession(session: AuthSession | null) {
  if (typeof window === "undefined") return;
  if (!session) {
    window.localStorage.removeItem(SESSION_KEY);
    return;
  }

  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function toSession(response: AuthResponse): AuthSession {
  return {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    user: response.user,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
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
          refreshToken: s.refreshToken,
          user: s.user,
        });
      },
      clearSession: () => updateSession(null),
    });
    return () => unregisterAuthSessionBridge();
  }, [updateSession]);

  useEffect(() => {
    const bootstrap = async () => {
      const rawSession = window.localStorage.getItem(SESSION_KEY);

      if (!rawSession) {
        setIsLoading(false);
        return;
      }

      let parsed: AuthSession;
      try {
        parsed = JSON.parse(rawSession) as AuthSession;
      } catch {
        persistSession(null);
        setIsLoading(false);
        return;
      }

      try {
        const refreshed = await refreshSession(parsed.refreshToken);
        const nextSession = toSession(refreshed);

        setSession(nextSession);
        persistSession(nextSession);
      } catch (e) {
        if (e instanceof ApiRequestError && e.status === 401) {
          persistSession(null);
          setSession(null);
        } else {
          setSession(parsed);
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
  }, [session?.accessToken, session?.refreshToken]);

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
    async (payload: {
      email: string;
      password: string;
      displayName?: string;
    }) => {
      const response = await registerRequest(payload);
      updateSession(toSession(response));
    },
    [updateSession],
  );

  const logout = useCallback(() => {
    updateSession(null);
  }, [updateSession]);

  const redeemPromoCode = useCallback(
    async (code: string) => {
      if (!sessionRef.current) {
        throw new Error("You need to sign in first");
      }

      await redeemPromoCodeRequest(code);
      const user = await getProfile();
      const base = sessionRef.current;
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
    [
      session,
      isLoading,
      login,
      register,
      logout,
      redeemPromoCode,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
