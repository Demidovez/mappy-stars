# Contact form & notifications

A public contact form and a thin notifications layer. The contact form is delivered to
Telegram and/or email (Resend); either channel succeeding is enough. Welcome and export
emails are still log-only stubs.

Key files:

- `src/server/modules/contact/{contact-service,schemas}.ts`
- `src/server/modules/notifications/notifications-service.ts`
- `src/server/modules/notifications/{telegram,resend,delivery}.ts`
- Route: `src/app/api/contact/route.ts`

## Contact form

**`POST /api/contact`** (no auth). Body validated by `submitContactSchema`:

- `contact` — string, 1–100 chars (an email/phone/handle; no format validation).
- `message` — string, 1–3000 chars.
- `locale` — optional `"en" | "ru"`.
- `origin` — optional `"editor" | "home" | "error_page"`; shown in Telegram/email as where the form was opened.

**Rate limit: 5 / 60s.** The route validates and calls `submitContact` → `sendContactForm`.
On success it returns `{ ok: true }`. If at least one channel is configured but every
configured channel fails, the route returns **503** so the sender can retry.

## Notifications service

- `sendWelcomeEmail(email, displayName?)` — log-only stub; never throws.
- `sendExportReadyEmail(email, fileName)` — log-only stub; never throws.
- `sendContactForm({ contact, message, locale })` — delivers to Telegram and/or Resend.
- `sendGalleryLargeUploadAlert(...)` — Telegram when a user uploads a gallery file **> 200 MiB** (does not block upload).
- `sendGalleryHighCountAlert(...)` — Telegram once when a user's gallery count crosses **> 300** images.

### Contact form delivery

`sendContactForm` posts to both channels in parallel and folds results with `combineDelivery`:

- **Any channel succeeds** → OK.
- **All channels unconfigured** → `console.warn` log and OK (keeps local dev working).
- **At least one channel configured, all fail** → `ServiceUnavailableError` (503).

#### Telegram

Reads `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CONTACT_CHAT_ID` via `getTelegramConfig()`.
Posts to the Bot API `sendMessage` (HTML mode, user input HTML-escaped). Message header
includes `TELEGRAM_SOURCE_NAME` (defaults to `"Unknown project"`).

Setup: create a bot via [@BotFather](https://t.me/BotFather) for the token, message the bot once,
then get your personal chat id (e.g. via [@userinfobot](https://t.me/userinfobot)).

#### Email (Resend)

Reads `RESEND_API_KEY` + `RESEND_FROM`. Sends plain text to `CONTACT_EMAIL_TO`
(defaults to `info@mappystars.com`). `RESEND_FROM` must be an address on a domain verified
in Resend, e.g. `Mappy Stars <noreply@mappystars.com>`.
