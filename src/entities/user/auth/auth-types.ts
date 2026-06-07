import { type ApiUser } from "@/shared/api";

export interface AuthSession {
  accessToken: string;
  user: ApiUser;
}

export interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  session: AuthSession | null;
  login: (payload: { email: string; password: string }) => Promise<void>;
  logout: () => void;
  redeemPromoCode: (code: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  register: (payload: { email: string; password: string; displayName?: string }) => Promise<void>;
}
