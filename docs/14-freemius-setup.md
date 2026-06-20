# Freemius setup (Merchant of Record)

Manual checklist for connecting [Freemius](https://freemius.com/) to Mappy Stars billing. The app uses **overlay checkout** and fulfills purchases via **webhooks**; nothing in Freemius is changed by automation from this repo.

## 1. Create SaaS product

In [Freemius Dashboard](https://dashboard.freemius.com), create a **SaaS** product named **Mappy Stars**.

Copy credentials from the product settings:

- `product_id`
- `public_key`
- `secret_key`
- `api_key`

## 2. Create plans

### Mappy Stars Plus

| Setting       | Value                   |
| ------------- | ----------------------- |
| Billing cycle | **Lifetime** (one-time) |
| Price         | **$14**                 |
| Licenses      | 1 (fixed)               |

Add a plan **feature** whose title includes “Credits” (e.g. `Credits`) and value is the included amount (e.g. `5000`). The app reads this for the landing page and for post-purchase credit grants when Freemius `quota` on the license is the license count (`1`), not credits.

Note the **plan id** for env `FREEMIUS_PLUS_PLAN_ID`.

### Mappy Stars Credits (top-up)

| Setting       | Value                                        |
| ------------- | -------------------------------------------- |
| Billing cycle | **Lifetime**                                 |
| Price         | **$4 per license** (per-unit / multisite)    |
| Licenses      | Buyer selects quantity **1–100** in checkout |

Each license = 1 pack × 2000 credits. Note the **plan id** for env `FREEMIUS_TOPUP_PLAN_ID`.

### Coupons (optional)

Create coupons in Freemius for either plan. The webhook accepts the **discounted** amount from the purchase while granting **full** credits from the plan (Plus feature / pricing tier, or top-up `quota` / tier licenses). `payments.amountUsdCents` stores the discounted amount.

## 3. Webhooks

Freemius Dashboard → product → **Webhooks** (or Developer → Webhooks):

```
https://<your-production-host>/api/billing/webhooks/freemius
```

Subscribe to:

- `license.created` — grant credits / Plus tier
- `license.deleted` — refund clawback

Optional (defensive): `license.cancelled`, `license.expired`.

For local testing: expose the dev server (ngrok, Cloudflare tunnel) and point a staging webhook URL at it.

## 4. Checkout styling (optional)

Brand-themed CSS lives at [`public/freemius-checkout.css`](../public/freemius-checkout.css) (served as a static file after deploy).

Freemius Dashboard → **Plans** → **Customization** → **Custom Checkout CSS file**:

```
https://mappy-stars.shoomit.com/freemius-checkout.css
```

Uses Mappy Stars cream/teal palette and Golos Text. No app rebuild required after CSS-only edits — redeploy (or sync `public/`) so the URL serves the new file; Freemius loads it on the next checkout open.

### Cart abandonment emails (disabled)

Freemius sends up to 3 follow-up emails when a buyer enters an email in checkout but does not complete the purchase. Mappy Stars disables this via `cart: false` in [`create-freemius-checkout-handler.ts`](../src/shared/lib/create-freemius-checkout-handler.ts), because checkout runs for already logged-in users and recovery emails are not desired.

Transactional emails (receipt, refund, etc.) are unaffected.

## 5. Sandbox

Dashboard → **Plans** → **Sandbox** tab — copy sandbox token parameters for non-production testing.

Set `FREEMIUS_SANDBOX=true` in staging/local `.env`.

## 6. Environment variables

Copy from [`.env.example`](../.env.example) into production (and staging if needed):

```env
PAYMENT_PROVIDER=freemius

FREEMIUS_PRODUCT_ID=
FREEMIUS_PUBLIC_KEY=
FREEMIUS_API_KEY=
FREEMIUS_SECRET_KEY=   # must be quoted in .env if it contains `#` (comment char)
FREEMIUS_PLUS_PLAN_ID=
FREEMIUS_TOPUP_PLAN_ID=
FREEMIUS_SANDBOX=false

# Client overlay checkout (public keys only — optional; server returns freemiusClient in checkout response)
NEXT_PUBLIC_FREEMIUS_PRODUCT_ID=
NEXT_PUBLIC_FREEMIUS_PUBLIC_KEY=
```

Local development keeps `PAYMENT_PROVIDER=mock` (instant free fulfillment).

## 7. Smoke test

1. Set `PAYMENT_PROVIDER=freemius` and `FREEMIUS_SANDBOX=true` on staging.
2. Log in, open **Buy credits**, choose Plus or top-up → Freemius overlay opens in-app.
3. Complete a **sandbox** purchase.
4. Confirm webhook returns `200` and `GET /api/billing/me` shows new credits / PLUS tier.
5. Delete/refund the test license in Freemius → credits clawed back and PLUS removed if applicable.
6. **Cart recovery off:** open checkout, enter email, close without buying → no cart appears in Freemius Dashboard → **Carts** (or `is_disabled: true`), and no follow-up email after ~60 min.

## References

- [Freemius JS SDK](https://freemius.com/help/documentation/saas-sdk/js-sdk/)
- [Overlay checkout](https://freemius.com/help/documentation/checkout/integration/overlay-checkout)
- [Webhooks](https://freemius.com/help/documentation/saas-sdk/js-sdk/integration)
