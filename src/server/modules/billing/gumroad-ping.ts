import { getGumroadConfig } from "@/server/config/gumroad";
import { MAX_TOPUP_QUANTITY, PLUS_PLAN_PRICE_USD, TOPUP_UNIT_PRICE_USD } from "@/server/modules/billing/credits-config";

import type { CheckoutKind } from "@/server/modules/billing/payment-provider";

export type GumroadPingPayload = Record<string, string>;

export function parseGumroadPingBody(bodyText: string): GumroadPingPayload {
  const params = new URLSearchParams(bodyText);
  const payload: GumroadPingPayload = {};

  for (const [key, value] of params.entries()) {
    payload[key] = value;
  }

  return payload;
}

function parsePositiveInt(raw: string | undefined): null | number {
  if (raw === undefined || raw === "") {
    return null;
  }

  const parsed = Number.parseInt(raw, 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function isTrustedSeller(payload: GumroadPingPayload): boolean {
  const config = getGumroadConfig();

  return payload.seller_id === config.sellerId;
}

export function resolveCheckoutKind(productId: string): CheckoutKind | null {
  const config = getGumroadConfig();

  if (productId === config.plusProductId) {
    return "plus_plan";
  }

  if (productId === config.topupProductId) {
    return "credits_topup";
  }

  return null;
}

export function extractUserId(payload: GumroadPingPayload): null | string {
  const config = getGumroadConfig();
  const fromField = payload[config.customFieldUserId]?.trim();

  if (fromField) {
    return fromField;
  }

  return null;
}

export function getListPriceCents(kind: CheckoutKind, quantity: number): number {
  if (kind === "plus_plan") {
    return PLUS_PLAN_PRICE_USD * 100;
  }

  return quantity * TOPUP_UNIT_PRICE_USD * 100;
}

/** Accept list price or any lower amount (Gumroad offer codes / discounts). Reject overpayment vs list. */
export function validateSalePrice(kind: CheckoutKind, priceCents: number, quantity: number): boolean {
  if (!Number.isFinite(priceCents) || priceCents <= 0) {
    return false;
  }

  if (kind === "plus_plan") {
    if (quantity !== 1) {
      return false;
    }

    return priceCents <= getListPriceCents(kind, quantity);
  }

  if (quantity > MAX_TOPUP_QUANTITY) {
    return false;
  }

  return priceCents <= getListPriceCents(kind, quantity);
}

export interface ParsedGumroadSale {
  kind: CheckoutKind;
  offerCode: null | string;
  priceCents: number;
  quantity: number;
  saleId: string;
  userId: null | string;
}

export function parseGumroadSale(payload: GumroadPingPayload): null | ParsedGumroadSale {
  if (!isTrustedSeller(payload)) {
    return null;
  }

  const currency = payload.currency?.toLowerCase();

  if (currency && currency !== "usd") {
    return null;
  }

  const productId = payload.product_id;

  if (!productId) {
    return null;
  }

  const kind = resolveCheckoutKind(productId);

  if (!kind) {
    return null;
  }

  const saleId = payload.sale_id;

  if (!saleId) {
    return null;
  }

  if (payload.refunded === "true") {
    return null;
  }

  const priceCents = Number.parseInt(payload.price ?? "", 10);
  const quantity = kind === "plus_plan" ? 1 : (parsePositiveInt(payload.quantity) ?? 1);

  if (!validateSalePrice(kind, priceCents, quantity)) {
    return null;
  }

  const userId = extractUserId(payload);
  const offerCode = payload.offer_code?.trim() || null;

  return { saleId, userId, kind, quantity, priceCents, offerCode };
}

export function parseGumroadRefundSaleId(payload: GumroadPingPayload): null | string {
  if (!isTrustedSeller(payload)) {
    return null;
  }

  return payload.sale_id ?? null;
}

export function isGumroadRefundEvent(payload: GumroadPingPayload): boolean {
  if (payload.resource_name === "refund") {
    return true;
  }

  return payload.refunded === "true";
}

export function isGumroadSaleEvent(payload: GumroadPingPayload): boolean {
  if (payload.resource_name === "refund") {
    return false;
  }

  if (payload.refunded === "true") {
    return false;
  }

  return payload.resource_name === "sale" || Boolean(payload.sale_id && payload.product_id);
}
