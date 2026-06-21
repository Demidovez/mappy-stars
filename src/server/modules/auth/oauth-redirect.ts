import { getSiteUrl } from "@/shared/lib/site-metadata";

interface OAuthRedirectOutcome {
  existingAccount?: boolean;
  nameUpdated?: boolean;
  needsProfileName?: boolean;
}

export function sanitizeOAuthReturnTo(returnTo: null | string | undefined): string {
  if (!returnTo?.trim()) {
    return "/";
  }

  try {
    const siteOrigin = new URL(getSiteUrl()).origin;
    const resolved = new URL(returnTo, getSiteUrl());

    if (resolved.origin !== siteOrigin) {
      return "/";
    }

    if (!resolved.pathname.startsWith("/")) {
      return "/";
    }

    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/";
  }
}

export function buildOAuthRedirectUrl(returnTo: string, params: Record<string, string | undefined>): string {
  const url = new URL(returnTo, getSiteUrl());

  for (const [key, value] of Object.entries(params)) {
    if (value) {
      url.searchParams.set(key, value);
    }
  }

  return url.toString();
}

export function buildOAuthSuccessRedirect(returnTo: string, authOutcome?: OAuthRedirectOutcome): string {
  if (authOutcome?.needsProfileName) {
    return buildOAuthRedirectUrl(returnTo, { authOutcome: "needsProfileName" });
  }

  if (authOutcome?.existingAccount) {
    return buildOAuthRedirectUrl(returnTo, {
      authOutcome: "existingAccount",
      nameUpdated: authOutcome.nameUpdated ? "1" : undefined,
    });
  }

  return new URL(returnTo, getSiteUrl()).toString();
}

export function buildOAuthFailureRedirect(returnTo: string, authError: string): string {
  return buildOAuthRedirectUrl(returnTo, { authError });
}
