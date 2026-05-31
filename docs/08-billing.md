# Billing, subscriptions & promo codes

A lightweight subscription model with three tiers and promo-code activation. There is **no
payment integration yet** — tier upgrades currently happen only by redeeming a promo code.

Key files:
- `src/server/modules/billing/{billing-service,schemas}.ts`
- `src/server/modules/promocodes/promocodes-service.ts`
- Routes: `src/app/api/billing/me/route.ts`, `src/app/api/billing/promo-codes/redeem/route.ts`

## Tiers

`FREE` (default), `PLUS`, `PRO` (`SubscriptionTier` in `common/enums.ts`). The user's
current tier is denormalized onto `users.subscription_tier`; `users.promo_code_activated_at`
records when a code was last applied. The `subscriptions` table keeps an audit row per
activation.

Tier currently gates **export** (Pro only — see `05-export.md`).

## Endpoints (authenticated)

**`GET /api/billing/me`** → `getCurrentPlan`:

```jsonc
{ "currentTier": "FREE|PLUS|PRO",
  "promoCodeActivatedAt": "<iso>|null",
  "availableTiers": ["FREE", "PLUS", "PRO"] }
```

**`POST /api/billing/promo-codes/redeem`** → `redeemPromoCode`, body `{ code }` (3–32 chars):
1. `resolvePromoCode(code)` — case-insensitive (`trim().toUpperCase()`) lookup. Unknown →
   `400 "Promo code is invalid"`.
2. Updates `users.subscription_tier` and stamps `promo_code_activated_at = now()`.
3. Inserts a `subscriptions` row (`source: "promo_code"`, `status: "active"`, `started_at:
   now()`, `ended_at: null`).
4. Returns `{ success, currentTier, promoCode, activatedAt }`.

## Promo codes

Codes are defined in `promocodes-service.ts` as an extensible map. Currently shipped:
`VIP1` → `PRO`. There is no expiry/usage-limit logic on codes yet.
