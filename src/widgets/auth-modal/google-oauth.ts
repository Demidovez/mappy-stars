import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { readAuthPendingAction } from "@/shared/lib/auth-pending-action";

export function buildGoogleOAuthStartUrl(options: {
  intent: AuthIntent;
  firstName?: string;
  lastName?: string;
  returnTo?: string;
}): string {
  const params = new URLSearchParams({ intent: options.intent });

  if (options.firstName?.trim()) {
    params.set("firstName", options.firstName.trim());
  }

  if (options.lastName?.trim()) {
    params.set("lastName", options.lastName.trim());
  }

  if (options.returnTo?.trim()) {
    params.set("returnTo", options.returnTo.trim());
  } else if (typeof window !== "undefined") {
    params.set("returnTo", `${window.location.pathname}${window.location.search}${window.location.hash}`);
  }

  const pendingAction = readAuthPendingAction();

  if (pendingAction) {
    params.set("pendingAction", pendingAction);
  }

  return `/api/auth/oauth/google?${params.toString()}`;
}
