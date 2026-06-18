import { getEnv, requireEnv } from "@/server/config/env";

export type PaymentProviderName = "freemius" | "mock";

export function getPaymentProviderName(): PaymentProviderName {
  const raw = getEnv("PAYMENT_PROVIDER") ?? "mock";

  return raw === "freemius" ? "freemius" : "mock";
}

export interface FreemiusConfig {
  apiKey: string;
  plusPlanId: string;
  productId: string;
  publicKey: string;
  secretKey: string;
  topupPlanId: string;
}

export function getFreemiusConfig(): FreemiusConfig {
  return {
    productId: requireEnv("FREEMIUS_PRODUCT_ID"),
    publicKey: requireEnv("FREEMIUS_PUBLIC_KEY"),
    apiKey: requireEnv("FREEMIUS_API_KEY"),
    secretKey: requireEnv("FREEMIUS_SECRET_KEY"),
    plusPlanId: requireEnv("FREEMIUS_PLUS_PLAN_ID"),
    topupPlanId: requireEnv("FREEMIUS_TOPUP_PLAN_ID"),
  };
}

export function isFreemiusSandbox(): boolean {
  const raw = getEnv("FREEMIUS_SANDBOX") ?? "false";

  return raw === "true" || raw === "1";
}

export function isFreemiusConfigured(): boolean {
  try {
    getFreemiusConfig();

    return true;
  } catch {
    return false;
  }
}
