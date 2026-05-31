import { SubscriptionTier } from "@/server/modules/common/enums";

export interface PromoCodeResolution {
  code: string;
  tier: SubscriptionTier;
}

const supportedCodes = new Map<string, PromoCodeResolution>([
  ["VIP1", { code: "VIP1", tier: SubscriptionTier.Pro }],
]);

export function resolvePromoCode(code: string): PromoCodeResolution | null {
  return supportedCodes.get(code.trim().toUpperCase()) ?? null;
}
