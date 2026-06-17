# Billing & credits

Credit-based monetization with optional **Gumroad** as Merchant of Record (MoR). Exports cost credits; users buy **Plus** (one-time) or **credit top-ups**.

Key files:

- `src/server/modules/billing/{billing-service,credits-config,payment-provider,gumroad-provider,gumroad-ping}.ts`
- `src/server/modules/credits/credits-service.ts`
- Routes: `src/app/api/billing/me/route.ts`, `src/app/api/billing/checkout/route.ts`, `src/app/api/billing/webhooks/gumroad/route.ts`
- Manual Gumroad setup: [`14-gumroad-setup.md`](14-gumroad-setup.md)

## Tiers

`FREE` (default) and `PLUS` (`SubscriptionTier` in `common/enums.ts`). Plus is granted by a **one-time** Gumroad purchase ($19 → 5000 credits + `PLUS` tier). `PRO` exists in the schema but is not sold via the app.

Export is gated by **credits** (200 per download), not tier — see `05-export.md`.

## Pricing (server source of truth)

Defined in `credits-config.ts`, exposed via `GET /api/billing/me` → `pricing`:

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

| `PAYMENT_PROVIDER` | Behaviour                                                |
| ------------------ | -------------------------------------------------------- |
| `mock` (default)   | Instant fulfillment, no charge                           |
| `gumroad`          | `{ status: "redirect", redirectUrl }` → Gumroad checkout |

### `POST /api/billing/webhooks/gumroad` (Gumroad Ping)

`application/x-www-form-urlencoded` body. Validates `seller_id`, `product_id`, price, and `sale_id`; idempotent fulfillment via `payments.providerRef`. Handles **refund** pings with credit clawback and PLUS downgrade.

**Offer codes / discounts:** Gumroad Ping sends the **actual** amount paid in `price` (cents). The webhook accepts any `0 < price ≤ list price` for the product and quantity. The buyer still receives the **full** entitlement (Plus + 5000 credits, or `quantity × 1000` top-up credits). `payments.amountUsdCents` stores the discounted amount; `offer_code` is saved in the credit ledger metadata when present.

## Data model

- `users.credits` — balance
- `credit_transactions` — ledger (`plus_purchase`, `topup_purchase`, `export_debit`, `purchase_refund`, …)
- `payments` — audit (`provider`, `providerRef`, `kind`, amounts)
- `subscriptions` — audit row when Plus is activated
