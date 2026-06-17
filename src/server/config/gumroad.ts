import { getEnv, requireEnv } from "@/server/config/env";

export type PaymentProviderName = "gumroad" | "mock";

export function getPaymentProviderName(): PaymentProviderName {
  const raw = getEnv("PAYMENT_PROVIDER") ?? "mock";

  return raw === "gumroad" ? "gumroad" : "mock";
}

export interface GumroadConfig {
  customFieldUserId: string;
  plusProductId: string;
  plusProductUrl: string;
  sellerId: string;
  topupProductId: string;
  topupProductUrl: string;
}

export function getGumroadConfig(): GumroadConfig {
  return {
    sellerId: requireEnv("GUMROAD_SELLER_ID"),
    plusProductId: requireEnv("GUMROAD_PLUS_PRODUCT_ID"),
    topupProductId: requireEnv("GUMROAD_TOPUP_PRODUCT_ID"),
    plusProductUrl: requireEnv("GUMROAD_PLUS_PRODUCT_URL"),
    topupProductUrl: requireEnv("GUMROAD_TOPUP_PRODUCT_URL"),
    customFieldUserId: getEnv("GUMROAD_CUSTOM_FIELD_USER_ID") ?? "user_id",
  };
}

export function isGumroadConfigured(): boolean {
  try {
    getGumroadConfig();

    return true;
  } catch {
    return false;
  }
}
