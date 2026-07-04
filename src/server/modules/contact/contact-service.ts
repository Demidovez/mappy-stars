import { sendContactForm } from "@/server/modules/notifications/notifications-service";

import type { SubmitContactInput } from "./schemas";

export async function submitContact(dto: SubmitContactInput): Promise<void> {
  // Honeypot tripped — a bot filled a hidden field. Accept the request (so the bot sees a
  // normal success) but drop it instead of forwarding to the team's notification channels.
  if (dto.company && dto.company.trim().length > 0) {
    return;
  }

  const { company: _company, ...payload } = dto;

  return sendContactForm(payload);
}
