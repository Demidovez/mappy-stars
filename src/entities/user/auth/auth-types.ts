import { type ApiUser, type AuthResponse, type OtpSendResponse } from "@/shared/api/types";
import { type AuthHint } from "@/shared/lib/auth-hint";

export type { AuthHint };

export type AuthIntent = "login" | "register";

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
  completeProfileName: (payload: { firstName: string; lastName: string }) => Promise<void>;
  establishSession: (pack: AuthResponse) => void;
  /** Latest session without waiting for a React re-render (e.g. right after login). */
  getSessionSync: () => AuthSession | null;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  sendOtp: (payload: { email: string; userId?: string }) => Promise<OtpSendResponse>;
  /** Poll GET /billing/me and merge credits/tier into session. Returns true when baseline differs. */
  syncBillingState: (baseline: BillingBaseline) => Promise<boolean>;
  verifyOtp: (payload: {
    intent: AuthIntent;
    otp: string;
    userId: string;
    accountExistedAtSend?: boolean;
    firstName?: string;
    lastName?: string;
  }) => Promise<AuthResponse>;
}
