import { type ApiUser, type AuthResponse, type RegisterPendingResponse } from "@/shared/api";
import { type AuthHint } from "@/shared/lib/auth-hint";

export type { AuthHint };

export interface AuthSession {
  accessToken: string;
  user: ApiUser;
}

export interface BillingSnapshot {
  credits: number;
  subscriptionTier: ApiUser["subscriptionTier"];
}

export interface BillingBaseline {
  credits: number;
  currentTier: string;
  userId: string;
}

export interface AuthContextValue {
  authHint: AuthHint;
  isAuthenticated: boolean;
  /** False until localStorage auth hint is read on the client (avoids guest UI flash). */
  isAuthHintReady: boolean;
  isLoading: boolean;
  session: AuthSession | null;
  applyBillingSnapshot: (snapshot: BillingSnapshot) => void;
  establishSession: (pack: AuthResponse) => void;
  /** Latest session without waiting for a React re-render (e.g. right after login). */
  getSessionSync: () => AuthSession | null;
  login: (payload: { email: string; password: string }) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  register: (payload: { email: string; password: string; displayName?: string }) => Promise<RegisterPendingResponse>;
  /** Poll GET /billing/me and merge credits/tier into session. Returns true when baseline differs. */
  syncBillingState: (baseline: BillingBaseline) => Promise<boolean>;
}
