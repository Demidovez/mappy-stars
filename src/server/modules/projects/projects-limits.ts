import { SubscriptionTier } from "@/server/modules/common/enums";

export const FREE_MAX_PROJECTS = 1;

export function isPlusTier(tier: SubscriptionTier): boolean {
  return tier === SubscriptionTier.Plus || tier === SubscriptionTier.Pro;
}

export function canOwnMoreProjects(tier: SubscriptionTier, projectCount: number): boolean {
  if (isPlusTier(tier)) {
    return true;
  }

  return projectCount < FREE_MAX_PROJECTS;
}
