import { getSiteUrl } from "@/shared/lib/site-metadata";

export function getEmailVerificationRedirectUrl(): string {
  return new URL("/verify-email", `${getSiteUrl()}/`).toString();
}
