# Billing & credits

Credit-based monetization with optional **Freemius** as Merchant of Record (MoR). Exports cost credits; users buy **Plus** (one-time) or **credit top-ups**.

Key files:

- `src/server/modules/billing/{billing-service,credits-config,payment-provider,freemius-provider,freemius-webhook,freemius-fulfillment,freemius-pricing}.ts`
- `src/server/modules/credits/credits-service.ts`
- Routes: `src/app/api/billing/{me,pricing,checkout,sync,webhooks/freemius}/route.ts`
- Manual Freemius setup: [`15-freemius-setup.md`](15-freemius-setup.md)

## Tiers

`FREE` (default) and `PLUS` (`SubscriptionTier` in `common/enums.ts`). Plus is granted by a **one-time** Freemius purchase ($14 → 5000 credits + `PLUS` tier). Top-up checkout requires an active Plus tier.

Export is gated by **credits**, not tier alone — see `05-export.md`. Export debit amounts are defined in `src/shared/lib/export-credit-pricing.ts` (base 200 + add-ons for poster size and format).

## Pricing (server source of truth)

Plan and top-up pricing in `credits-config.ts` / `shared/lib/credits-pricing-default.ts`. With `PAYMENT_PROVIDER=freemius`, live prices are resolved from the Freemius API (`freemius-pricing.ts`). Export costs are **not** in the billing API — they live in `export-credit-pricing.ts`:

| Item            | Price | Credits                     |
| --------------- | ----- | --------------------------- |
| Signup (FREE)   | —     | 500                         |
| Plus (one-time) | $14   | 5000                        |
| Top-up unit     | $4    | 2000 per pack (1–100 packs) |
| Export (base)   | —     | 200 (A4/A5 PNG) + add-ons   |

Export add-ons (credits): PDF +30; poster size A3 +10, A2 +20, A1 +30, A0 +40, Custom +50; custom-shape divider +20; nine-slice canvas frame +40 (each once per project export).

## Endpoints

### `GET /api/billing/pricing` (public)

Returns `CreditsPricing` (signup/Plus/top-up amounts and USD prices). Used by the landing page and checkout UI before login. No auth required.

### `GET /api/billing/me` (authenticated)

Returns `currentTier`, `credits`, `availableTiers`, and `pricing`.

### `POST /api/billing/checkout` (authenticated)

Body: `{ kind: "plus_plan" | "credits_topup", quantity?: number }` (quantity for top-up only, 1–100).

| `PAYMENT_PROVIDER` | Behaviour                                                                         |
| ------------------ | --------------------------------------------------------------------------------- |
| `mock` (default)   | Instant fulfillment, no charge                                                    |
| `freemius`         | `{ status: "overlay", checkoutOptions, freemiusClient }` → Freemius overlay modal |

### `POST /api/billing/sync` (authenticated)

Body: `{ licenseId }`. Client-side fulfillment fallback when Freemius webhooks are delayed or unreachable (e.g. local dev). Calls `fulfillFreemiusLicense` idempotently for the authenticated user.

### `POST /api/billing/webhooks/freemius` (Freemius webhooks)

JSON body with HMAC signature. Handles `license.created` (fulfillment) and `license.deleted` (refund clawback). Idempotent via `payments.providerRef` = Freemius `license_id`.

**Coupons / discounts:** Freemius sends the **actual** amount paid. The buyer still receives the **full** entitlement (Plus + 5000 credits, or `quantity × 2000` top-up credits). `payments.amountUsdCents` stores the discounted amount.

## Data model

- `users.credits` — balance
- `credit_transactions` — ledger (`plus_purchase`, `topup_purchase`, `export_debit`, `export_refund`, `purchase_refund`, …)
- `payments` — audit (`provider`, `providerRef`, `kind`, amounts)
- `subscriptions` — audit row when Plus is activated
