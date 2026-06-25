import { SubscriptionTier } from "@/server/modules/common/enums";

const MIB = 1024 * 1024;

export const USER_IMAGE_FREE_MAX_COUNT = 10;
export const USER_IMAGE_PLUS_MAX_COUNT = 1000;
export const USER_IMAGE_FREE_MAX_BYTES = 10 * MIB;
export const USER_IMAGE_PLUS_MAX_BYTES = 300 * MIB;
export const USER_IMAGE_LARGE_UPLOAD_ALERT_BYTES = 200 * MIB;
export const USER_IMAGE_HIGH_COUNT_ALERT_THRESHOLD = 300;

export function isPlusTier(tier: SubscriptionTier): boolean {
  return tier === SubscriptionTier.Plus || tier === SubscriptionTier.Pro;
}

export function maxImageCountForTier(tier: SubscriptionTier): number {
  return isPlusTier(tier) ? USER_IMAGE_PLUS_MAX_COUNT : USER_IMAGE_FREE_MAX_COUNT;
}

export function maxImageBytesForTier(tier: SubscriptionTier): number {
  return isPlusTier(tier) ? USER_IMAGE_PLUS_MAX_BYTES : USER_IMAGE_FREE_MAX_BYTES;
}
