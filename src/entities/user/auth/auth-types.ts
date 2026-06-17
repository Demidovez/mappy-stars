import { type ApiUser } from "@/shared/api";

export interface AuthSession {
  accessToken: string;
  user: ApiUser;
}

export interface BillingBaseline {
  credits: number;
  currentTier: string;
  userId: string;
}

export interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  session: AuthSession | null;
  login: (payload: { email: string; password: string }) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  register: (payload: { email: string; password: string; displayName?: string }) => Promise<void>;
  /** Poll GET /billing/me and merge credits/tier into session. Returns true when baseline differs. */
  syncBillingState: (baseline: BillingBaseline) => Promise<boolean>;
}
