import { getFreemiusConfig } from "@/server/config/freemius";
import { getFreemius } from "@/server/lib/freemius";
import { fulfillPurchaseFromWebhook, revokePurchaseFromWebhook } from "@/server/modules/billing/billing-service";
import { PLUS_PLAN_PRICE_USD, TOPUP_UNIT_PRICE_USD } from "@/server/modules/billing/credits-config";
import * as usersService from "@/server/modules/users/users-service";

import type { CheckoutKind } from "./payment-provider";
import type { PurchaseInfo } from "@freemius/sdk";

function resolveCheckoutKind(planId: string): CheckoutKind | null {
  const config = getFreemiusConfig();

  if (planId === config.plusPlanId) {
    return "plus_plan";
  }

  if (planId === config.topupPlanId) {
    return "credits_topup";
  }

  return null;
}

function amountUsdCentsFromPurchase(purchase: PurchaseInfo, kind: CheckoutKind, quantity: number): number {
  if (purchase.initialAmount !== null && purchase.initialAmount > 0) {
    return Math.round(purchase.initialAmount * 100);
  }

  if (kind === "plus_plan") {
    return PLUS_PLAN_PRICE_USD * 100;
  }

  return quantity * TOPUP_UNIT_PRICE_USD * 100;
}

function quantityFromPurchase(purchase: PurchaseInfo, kind: CheckoutKind): number {
  if (kind === "plus_plan") {
    return 1;
  }

  const quota = purchase.quota;

  if (quota !== null && quota > 0) {
    return quota;
  }

  return 1;
}

async function handleLicenseCreated(licenseId: string): Promise<void> {
  const freemius = getFreemius();
  const purchase = await freemius.purchase.retrievePurchase(licenseId);

  if (!purchase) {
    console.warn("[freemius-webhook] purchase not found for license", { licenseId });

    return;
  }

  const kind = resolveCheckoutKind(purchase.planId);

  if (!kind) {
    console.warn("[freemius-webhook] ignored license for unknown plan", {
      licenseId,
      planId: purchase.planId,
    });

    return;
  }

  const quantity = quantityFromPurchase(purchase, kind);
  const amountUsdCents = amountUsdCentsFromPurchase(purchase, kind, quantity);
  const user = await usersService.findByEmail(purchase.email);

  if (!user) {
    console.error("[freemius-webhook] user not found for license", {
      licenseId,
      email: purchase.email,
    });

    return;
  }

  try {
    await fulfillPurchaseFromWebhook(user.id, kind, quantity, licenseId, amountUsdCents);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.error("[freemius-webhook] fulfillment failed", { licenseId, message });
  }
}

async function handleLicenseDeleted(licenseId: string): Promise<void> {
  try {
    await revokePurchaseFromWebhook(licenseId);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.error("[freemius-webhook] revoke failed", { licenseId, message });
  }
}

export function createFreemiusWebhookListener() {
  const freemius = getFreemius();

  const listener = freemius.webhook.createListener({
    onError: (error) => {
      console.error("[freemius-webhook] listener error", error);

      return Promise.resolve();
    },
  });

  listener.on("license.created", async ({ data }) => {
    if (data.license_id) {
      await handleLicenseCreated(data.license_id);
    }
  });

  listener.on("license.deleted", async ({ data }) => {
    if (data.license_id) {
      await handleLicenseDeleted(data.license_id);
    }
  });

  return listener;
}
