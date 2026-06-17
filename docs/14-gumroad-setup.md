# Gumroad setup (Merchant of Record)

Manual checklist for connecting [Gumroad](https://gumroad.com/) to Mappy Stars billing. The app code reads products and fulfills purchases via **Ping** webhooks; nothing in Gumroad is changed by automation from this repo.

**Store:** `https://shoomit.gumroad.com`

## 1. Create products

Create **two one-time digital products** (not membership / subscription).

### Mappy Stars Plus

| Setting          | Value                                  |
| ---------------- | -------------------------------------- |
| Name             | Mappy Stars Plus                       |
| Price            | **$19** (fixed; not pay-what-you-want) |
| Custom permalink | `mappy-stars-plus` (example)           |
| Quantity         | Disabled (always 1)                    |

### Mappy Stars Credits

| Setting          | Value                                |
| ---------------- | ------------------------------------ |
| Name             | Mappy Stars Credits                  |
| Price            | **$4** per unit                      |
| Custom permalink | `mappy-stars-credits` (example)      |
| Quantity         | **Enabled** (buyer can choose 1–100) |

### Custom field (both products)

Add a **required** custom checkout field:

| Name      | Type | Purpose                                                                |
| --------- | ---- | ---------------------------------------------------------------------- |
| `user_id` | Text | Appwrite user id — prefilled by the app, used in Ping to grant credits |

Hide from receipt if Gumroad offers that option.

### Offer codes (optional)

You can create [offer codes](https://gumroad.com/help/article/128-offer-codes) in Gumroad for either product. The webhook accepts the **discounted** `price` from Ping as long as it is not above the list price. Buyers still receive the **full** Plus or top-up credits for the purchased quantity — only `payments.amountUsdCents` reflects the discount.

### Redirect after purchase (required)

Gumroad does **not** redirect automatically unless you configure it on **each** product. If `custom_delivery_url` is empty in the API, buyers stay on Gumroad’s receipt page.

In the **2025+ product editor** (tabs: Product · Content · Receipt · Share), there is no separate “Redirect to URL” setting. The **Insert** menu has Button, Divider, Input, etc. — but not an external redirect block. **Share** and account **OAuth** also do not control post-checkout redirect.

**Workaround (both products):** **Content** → **Insert** → **Button**:

| Field | Value                                                              |
| ----- | ------------------------------------------------------------------ |
| Label | `Back to Mappy Stars` (or `Вернуться в Mappy Stars`)               |
| URL   | `https://mappy-stars.shoomit.com/purchase/return?purchase=success` |

Add a short line above the button, e.g. “Thanks! Your credits are applied automatically.” → **Save changes**.

After pay, Gumroad shows its content page; the buyer clicks the button once. Credits still apply via Ping webhook — this is UX only, not fulfillment.

Optional: **Receipt** tab — add the same URL in the purchase email text.

Before checkout the app saves the current page in `sessionStorage`; `/purchase/return` sends the user back to that editor (or `/projects` as fallback) with `?purchase=success` and shows a success toast.

`custom_delivery_url` in the Gumroad API may stay `null`; that is expected with this UI.

> **Not this:** **Settings → Advanced → OAuth application → Redirect URI** is only for Gumroad OAuth login flows (API access). It does **not** send buyers back to your site after checkout. Mappy Stars does not use Gumroad OAuth for payments — leave that app as-is or ignore it.

## 2. Ping (webhooks)

Gumroad → **Settings** → **Advanced** → **Ping endpoint**:

```
https://<your-production-host>/api/billing/webhooks/gumroad
```

Enable pings for **sale** and **refund** (or use [Resource Subscriptions API](https://gumroad.com/api) with `resource_name=sale` and `resource_name=refund`).

Use **Send test ping** to verify `200` from the server.

For local testing: expose the dev server (ngrok, Cloudflare tunnel) and point a separate Ping URL at it, or rely on Gumroad test purchases (`test=true` in the payload).

## 3. Environment variables

Copy from [`.env.example`](../.env.example) into production (and staging if needed):

```env
PAYMENT_PROVIDER=gumroad

GUMROAD_SELLER_ID=          # seller_id from Ping payload (must match exactly)
GUMROAD_PLUS_PRODUCT_ID=    # product id for Plus
GUMROAD_TOPUP_PRODUCT_ID=   # product id for Credits
GUMROAD_PLUS_PRODUCT_URL=https://shoomit.gumroad.com/l/mappy-stars-plus
GUMROAD_TOPUP_PRODUCT_URL=https://shoomit.gumroad.com/l/mappy-stars-credits
GUMROAD_CUSTOM_FIELD_USER_ID=user_id
```

`GUMROAD_ACCESS_TOKEN` is optional for checkout redirects; required only if you add server-side sale verification later.

Local development keeps `PAYMENT_PROVIDER=mock` (instant free fulfillment).

## 4. Database

After deploying code that adds `payments.providerRef`, run on each Appwrite database:

```bash
npm run appwrite:bootstrap
```

## 5. Smoke test

1. Set `PAYMENT_PROVIDER=gumroad` on staging.
2. Log in, open **Buy credits**, choose Plus or top-up → redirect to Gumroad.
3. Complete a **test** purchase.
4. Confirm Ping returns `200` and `GET /api/billing/me` shows new credits / PLUS tier.
5. Refund the test sale in Gumroad → credits clawed back and PLUS removed if applicable.

## References

- [Send customers directly to payment form (`?wanted=true`)](https://gumroad.com/help/article/144-send-customers-directly-to-your-payment-form)
- [Build Gumroad into your website (URL parameters)](https://gumroad.com/help/article/44-build-gumroad-into-your-website)
- [Gumroad API](https://gumroad.com/api)
