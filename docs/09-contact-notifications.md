# Contact form & notifications

A public contact form and a thin notifications layer. The notifications layer is currently a
**stub** — it logs but does not deliver — so the rest of the app can call it freely without
failing.

Key files:
- `src/server/modules/contact/{contact-service,schemas}.ts`
- `src/server/modules/notifications/notifications-service.ts`
- Route: `src/app/api/contact/route.ts`

## Contact form

**`POST /api/contact`** (no auth). Body validated by `submitContactSchema`:
- `contact` — string, 1–100 chars (an email/phone/handle; no format validation).
- `message` — string, 1–3000 chars.
- `locale` — optional `"en" | "ru"`.

**Rate limit: 5 / 60s.** The route validates, calls `submitContact` → `sendContactForm`,
and always returns `{ ok: true }` (even if delivery is a no-op).

## Notifications service

Three log-only functions that **never throw**:
- `sendWelcomeEmail(email, displayName?)` — called on registration.
- `sendExportReadyEmail(email, fileName)` — called when an export job completes.
- `sendContactForm({ contact, message, locale })` — called by the contact endpoint.

A code comment notes the original notify-bot (Telegram) integration was removed during the
monolith migration, with a TODO to wire up real email/Telegram delivery later. Until then,
treat these as no-ops that only emit `console.warn`.
