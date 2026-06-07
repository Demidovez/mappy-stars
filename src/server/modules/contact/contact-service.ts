import { sendContactForm } from "@/server/modules/notifications/notifications-service";

import type { SubmitContactInput } from "./schemas";

export async function submitContact(dto: SubmitContactInput): Promise<void> {
  return sendContactForm(dto);
}
