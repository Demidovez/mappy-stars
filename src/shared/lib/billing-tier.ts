import type { ApiUser } from "@/shared/api/types";

export function normalizeSubscriptionTier(tier: string | undefined): string {
  return tier?.trim().toUpperCase() ?? "FREE";
}

export function userHasPlusPlan(tier: string | undefined): boolean {
  return normalizeSubscriptionTier(tier) === "PLUS";
}

export function toSubscriptionTier(tier: string): ApiUser["subscriptionTier"] {
  const normalized = normalizeSubscriptionTier(tier);

  if (normalized === "PLUS" || normalized === "PRO") {
    return normalized;
  }

  return "FREE";
}
