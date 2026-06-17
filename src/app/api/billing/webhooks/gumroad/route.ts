import { NextResponse } from "next/server";

import { getPaymentProviderName, isGumroadConfigured } from "@/server/config/gumroad";
import * as billingRepo from "@/server/db/repositories/billing";
import { withErrorHandling } from "@/server/http/errors";
import { fulfillPurchaseFromWebhook, revokePurchaseFromWebhook } from "@/server/modules/billing/billing-service";
import {
  getListPriceCents,
  isGumroadRefundEvent,
  isGumroadSaleEvent,
  parseGumroadPingBody,
  parseGumroadRefundSaleId,
  parseGumroadSale,
} from "@/server/modules/billing/gumroad-ping";
import * as usersService from "@/server/modules/users/users-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GUMROAD_PROVIDER = "gumroad";

async function resolveUserIdForSale(
  payload: ReturnType<typeof parseGumroadPingBody>,
  parsed: NonNullable<ReturnType<typeof parseGumroadSale>>,
): Promise<null | string> {
  if (parsed.userId) {
    const byId = await usersService.findById(parsed.userId);

    if (byId) {
      return byId.id;
    }

    console.error("[gumroad-webhook] user_id field present but user not found", {
      saleId: parsed.saleId,
      userId: parsed.userId,
    });

    return null;
  }

  const email = payload.email?.trim();

  if (!email) {
    return null;
  }

  const byEmail = await usersService.findByEmail(email);

  if (byEmail) {
    console.warn("[gumroad-webhook] fulfilled sale via email fallback (user_id missing)", {
      saleId: parsed.saleId,
      email,
    });

    return byEmail.id;
  }

  return null;
}

export const POST = withErrorHandling(async (req: Request) => {
  if (getPaymentProviderName() !== "gumroad") {
    return NextResponse.json({ ok: true, skipped: "payment_provider_not_gumroad" });
  }

  if (!isGumroadConfigured()) {
    console.error("[gumroad-webhook] PAYMENT_PROVIDER=gumroad but Gumroad env is incomplete");

    return NextResponse.json({ ok: true, skipped: "gumroad_not_configured" });
  }

  const bodyText = await req.text();
  const payload = parseGumroadPingBody(bodyText);

  if (isGumroadRefundEvent(payload)) {
    const saleId = parseGumroadRefundSaleId(payload);

    if (saleId) {
      await revokePurchaseFromWebhook(saleId);
    }

    return NextResponse.json({ ok: true });
  }

  if (!isGumroadSaleEvent(payload)) {
    return NextResponse.json({ ok: true, skipped: "unknown_event" });
  }

  const parsed = parseGumroadSale(payload);

  if (!parsed) {
    console.warn("[gumroad-webhook] ignored sale ping", {
      productId: payload.product_id,
      sellerId: payload.seller_id,
      price: payload.price,
      offerCode: payload.offer_code,
    });

    return NextResponse.json({ ok: true, skipped: "invalid_sale" });
  }

  const listPriceCents = getListPriceCents(parsed.kind, parsed.quantity);

  if (parsed.priceCents < listPriceCents) {
    console.info("[gumroad-webhook] discounted sale accepted", {
      saleId: parsed.saleId,
      kind: parsed.kind,
      priceCents: parsed.priceCents,
      listPriceCents,
      offerCode: parsed.offerCode,
    });
  }

  const existing = await billingRepo.findPaymentByProviderRef(GUMROAD_PROVIDER, parsed.saleId);

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const userId = await resolveUserIdForSale(payload, parsed);

  if (!userId) {
    console.error("[gumroad-webhook] user not found for sale", {
      saleId: parsed.saleId,
      userIdField: parsed.userId,
      email: payload.email,
    });

    return NextResponse.json({ ok: true, skipped: "user_not_found" });
  }

  try {
    await fulfillPurchaseFromWebhook(
      userId,
      parsed.kind,
      parsed.quantity,
      parsed.saleId,
      parsed.priceCents,
      parsed.offerCode,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.error("[gumroad-webhook] fulfillment failed", { saleId: parsed.saleId, message });

    return NextResponse.json({ ok: true, error: "fulfillment_failed" });
  }

  return NextResponse.json({ ok: true });
});
