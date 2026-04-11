"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  getProfile,
  login as loginRequest,
  redeemPromoCode as redeemPromoCodeRequest,
  refreshSession,
  register as registerRequest,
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

  useEffect(() => {
    const bootstrap = async () => {
      const rawSession = window.localStorage.getItem(SESSION_KEY);

      if (!rawSession) {
        setIsLoading(false);
        return;
      }

      try {
        const parsed = JSON.parse(rawSession) as AuthSession;
        const refreshed = await refreshSession(parsed.refreshToken);
        const nextSession = toSession(refreshed);

        setSession(nextSession);
        persistSession(nextSession);
      } catch {
        persistSession(null);
      } finally {
        setIsLoading(false);
      }
    };

    void bootstrap();
  }, []);

  const updateSession = useCallback((nextSession: AuthSession | null) => {
    setSession(nextSession);
    persistSession(nextSession);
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
      if (!session) {
        throw new Error("You need to sign in first");
      }

      await redeemPromoCodeRequest(session.accessToken, code);
      const user = await getProfile(session.accessToken);

      updateSession({
        ...session,
        user,
      });
    },
    [session, updateSession],
  );

  const refreshProfile = useCallback(async () => {
    if (!session) {
      return;
    }

    const user = await getProfile(session.accessToken);
    updateSession({
      ...session,
      user,
    });
  }, [session, updateSession]);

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
