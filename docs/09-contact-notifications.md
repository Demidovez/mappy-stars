# Contact form & notifications

A public contact form and a thin notifications layer. The contact form is delivered to a
personal Telegram chat; the email channels are still log-only stubs.

Key files:
- `src/server/modules/contact/{contact-service,schemas}.ts`
- `src/server/modules/notifications/notifications-service.ts`
- `src/server/modules/notifications/telegram.ts`
- Route: `src/app/api/contact/route.ts`

## Contact form

**`POST /api/contact`** (no auth). Body validated by `submitContactSchema`:
- `contact` — string, 1–100 chars (an email/phone/handle; no format validation).
- `message` — string, 1–3000 chars.
- `locale` — optional `"en" | "ru"`.

**Rate limit: 5 / 60s.** The route validates and calls `submitContact` → `sendContactForm`.
On success it returns `{ ok: true }`. If Telegram is configured but delivery fails, the route
returns **503** so the sender can retry instead of silently losing the message.

## Notifications service

- `sendWelcomeEmail(email, displayName?)` — log-only stub; never throws.
- `sendExportReadyEmail(email, fileName)` — log-only stub; never throws.
- `sendContactForm({ contact, message, locale })` — delivers to Telegram.

### Telegram delivery (contact form)

`sendContactForm` reads `getTelegramConfig()` (`src/server/modules/notifications/telegram.ts`):

- **Both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CONTACT_CHAT_ID` set** → posts to the Bot API
  `sendMessage` (HTML mode, user input HTML-escaped). A non-OK Telegram response throws a
  `ServiceUnavailableError` (503); the raw Telegram error is logged server-side only.
- **Either unset** → falls back to a `console.warn` log and returns OK (keeps local dev working).

The bot is meant to be shared across projects, so the message header includes a source label
from `TELEGRAM_SOURCE_NAME` (defaults to `"Unknown project"`) — set it per project.

Setup: create a bot via [@BotFather](https://t.me/BotFather) for the token, message the bot once,
then get your personal chat id (e.g. via [@userinfobot](https://t.me/userinfobot)).
