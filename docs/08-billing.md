# Billing & credits

Credit-based monetization with optional **Freemius** as Merchant of Record (MoR). Exports cost credits; users buy **Plus** (one-time) or **credit top-ups**.

Key files:

- `src/server/modules/billing/{billing-service,credits-config,payment-provider,freemius-provider,freemius-webhook}.ts`
- `src/server/modules/credits/credits-service.ts`
- Routes: `src/app/api/billing/me/route.ts`, `src/app/api/billing/checkout/route.ts`, `src/app/api/billing/webhooks/freemius/route.ts`
- Manual Freemius setup: [`14-freemius-setup.md`](14-freemius-setup.md)

## Tiers

`FREE` (default) and `PLUS` (`SubscriptionTier` in `common/enums.ts`). Plus is granted by a **one-time** Freemius purchase ($19 → 5000 credits + `PLUS` tier).

Export is gated by **credits** (100 per download by default, overridable via `CREDITS_EXPORT_COST`), not tier — see `05-export.md`.

## Pricing (server source of truth)

Defined in `credits-config.ts` (reads `CREDITS_EXPORT_COST` from env), exposed via `GET /api/billing/me` → `pricing`:

| Item            | Price | Credits                     |
| --------------- | ----- | --------------------------- |
| Signup (FREE)   | —     | 500                         |
| Plus (one-time) | $19   | 5000                        |
| Top-up unit     | $4    | 1000 per pack (1–100 packs) |
| Export          | —     | 200 debited per job         |

## Endpoints

### `GET /api/billing/me` (authenticated)

Returns `currentTier`, `credits`, `availableTiers`, and `pricing`.

### `POST /api/billing/checkout` (authenticated)

Body: `{ kind: "plus_plan" | "credits_topup", quantity?: number }` (quantity for top-up only, 1–100).

| `PAYMENT_PROVIDER` | Behaviour                                                                         |
| ------------------ | --------------------------------------------------------------------------------- |
| `mock` (default)   | Instant fulfillment, no charge                                                    |
| `freemius`         | `{ status: "overlay", checkoutOptions, freemiusClient }` → Freemius overlay modal |

### `POST /api/billing/webhooks/freemius` (Freemius webhooks)

JSON body with HMAC signature. Handles `license.created` (fulfillment) and `license.deleted` (refund clawback). Idempotent via `payments.providerRef` = Freemius `license_id`.

**Coupons / discounts:** Freemius sends the **actual** amount paid. The buyer still receives the **full** entitlement (Plus + 5000 credits, or `quantity × 1000` top-up credits). `payments.amountUsdCents` stores the discounted amount.

## Data model

- `users.credits` — balance
- `credit_transactions` — ledger (`plus_purchase`, `topup_purchase`, `export_debit`, `purchase_refund`, …)
- `payments` — audit (`provider`, `providerRef`, `kind`, amounts)
- `subscriptions` — audit row when Plus is activated
