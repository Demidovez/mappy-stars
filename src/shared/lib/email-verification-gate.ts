import { type AuthSession } from "@/entities/user/auth/auth-types";

export function isEmailVerificationRequired(session: AuthSession | null | undefined): boolean {
  return Boolean(session && !session.user.emailVerified);
}
