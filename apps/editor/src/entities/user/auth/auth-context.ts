import { createContext } from "react";

import { ApiUser } from "@/entities/project/types";

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: ApiUser;
}

export interface AuthContextValue {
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

export const AuthContext = createContext<AuthContextValue | null>(null);
