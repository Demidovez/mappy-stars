import { getEnv } from "@/server/config/env";
import { ServiceUnavailableError } from "@/server/http/errors";
import { type ContactFormOrigin, formatContactFormOriginField } from "@/shared/lib/contact-form-origin";
import { API_ERROR } from "@/shared/lib/error-codes";

import { combineDelivery } from "./delivery";
import { sendContactEmail } from "./resend";
import { escapeHtml, sendTelegramMessage } from "./telegram";

/**
 * Notification layer. The contact form is delivered to Telegram and/or email
 * (Resend) when configured; either channel succeeding is enough. With no
 * channels configured, contact submissions are log-only so local dev keeps working.
 */

export async function sendWelcomeEmail(email: string, displayName?: null | string): Promise<void> {
  console.warn(`[notifications] welcome email scheduled for ${email} (${displayName ?? "anonymous user"})`);

  return Promise.resolve();
}

export async function sendExportReadyEmail(email: string, fileName: string): Promise<void> {
  console.warn(`[notifications] export ready email scheduled for ${email}: ${fileName}`);

  return Promise.resolve();
}

export async function sendContactForm(payload: {
  contact: string;
  message: string;
  origin?: ContactFormOrigin;
}): Promise<void> {
  const source = getEnv("TELEGRAM_SOURCE_NAME") ?? "Unknown project";
  const originField = formatContactFormOriginField(payload.origin);

  const telegramLines = [
    `📬 <b>New contact message</b>`,
    `<b>Source:</b> ${escapeHtml(source)}`,
    originField ? `<b>${escapeHtml(originField.label)}:</b> ${escapeHtml(originField.value)}` : null,
    `<b>Contact:</b> ${escapeHtml(payload.contact)}`,
    "",
    escapeHtml(payload.message),
  ].filter((line): line is string => line !== null);

  const plainLines = [
    `📬 New contact message`,
    `Source: ${source}`,
    originField ? `${originField.label}: ${originField.value}` : null,
    `Contact: ${payload.contact}`,
    "",
    payload.message,
  ].filter((line): line is string => line !== null);

  const telegramText = telegramLines.join("\n");
  const plainText = plainLines.join("\n");

  const [telegram, mail] = await Promise.all([
    sendTelegramMessage(telegramText),
    sendContactEmail(`New contact message from ${source}`, plainText),
  ]);

  const result = combineDelivery(telegram, mail);

  if (result.ok) {
    return;
  }

  if (result.error === "config") {
    console.warn("[notifications] contact form (no delivery channels configured, not delivered):", payload);

    return;
  }

  console.error("[notifications] contact form delivery failed on all configured channels");
  throw new ServiceUnavailableError(API_ERROR.CONTACT_DELIVERY_FAILED);
}

function formatBytes(sizeBytes: number): string {
  const mib = sizeBytes / (1024 * 1024);

  return `${mib.toFixed(1)} MiB`;
}

async function sendGalleryTelegramAlert(text: string): Promise<void> {
  const result = await sendTelegramMessage(text);

  if (result.ok) {
    return;
  }

  if (result.error === "config") {
    console.warn("[notifications] gallery alert (Telegram not configured):", text);

    return;
  }

  console.warn("[notifications] gallery alert Telegram delivery failed");
}

export async function sendGalleryLargeUploadAlert(payload: {
  displayName: string;
  email: string;
  fileName: string;
  sizeBytes: number;
  subscriptionTier: string;
  userId: string;
}): Promise<void> {
  const source = getEnv("TELEGRAM_SOURCE_NAME") ?? "Unknown project";

  const telegramText = [
    `🖼 <b>Large gallery upload</b>`,
    `<b>Source:</b> ${escapeHtml(source)}`,
    `<b>User ID:</b> ${escapeHtml(payload.userId)}`,
    `<b>Email:</b> ${escapeHtml(payload.email)}`,
    `<b>Name:</b> ${escapeHtml(payload.displayName)}`,
    `<b>Tier:</b> ${escapeHtml(payload.subscriptionTier)}`,
    `<b>File:</b> ${escapeHtml(payload.fileName)}`,
    `<b>Size:</b> ${escapeHtml(formatBytes(payload.sizeBytes))}`,
  ].join("\n");

  await sendGalleryTelegramAlert(telegramText);
}

export async function sendGalleryHighCountAlert(payload: {
  count: number;
  email: string;
  subscriptionTier: string;
  userId: string;
}): Promise<void> {
  const source = getEnv("TELEGRAM_SOURCE_NAME") ?? "Unknown project";

  const telegramText = [
    `📁 <b>Gallery high image count</b>`,
    `<b>Source:</b> ${escapeHtml(source)}`,
    `<b>User ID:</b> ${escapeHtml(payload.userId)}`,
    `<b>Email:</b> ${escapeHtml(payload.email)}`,
    `<b>Tier:</b> ${escapeHtml(payload.subscriptionTier)}`,
    `<b>Count:</b> ${payload.count}`,
  ].join("\n");

  await sendGalleryTelegramAlert(telegramText);
}

export async function sendNewUserRegistrationAlert(payload: {
  email: string;
  userId: string;
  displayName?: null | string;
}): Promise<void> {
  const source = getEnv("TELEGRAM_SOURCE_NAME") ?? "Unknown project";
  const displayName = payload.displayName?.trim() || "—";

  const telegramText = [
    `👤 <b>New user registration</b>`,
    `<b>Source:</b> ${escapeHtml(source)}`,
    `<b>User ID:</b> ${escapeHtml(payload.userId)}`,
    `<b>Email:</b> ${escapeHtml(payload.email)}`,
    `<b>Name:</b> ${escapeHtml(displayName)}`,
  ].join("\n");

  await sendGalleryTelegramAlert(telegramText);
}
