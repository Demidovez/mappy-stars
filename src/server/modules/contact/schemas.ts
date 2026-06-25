import { z } from "zod";

import { CONTACT_FORM_ORIGIN_VALUES } from "@/shared/lib/contact-form-origin";

export const submitContactSchema = z
  .object({
    contact: z.string().min(1).max(100),
    locale: z.enum(["en", "ru"]).optional(),
    message: z.string().min(1).max(3000),
    origin: z.enum(CONTACT_FORM_ORIGIN_VALUES).optional(),
  })
  .strict();

export type SubmitContactInput = z.infer<typeof submitContactSchema>;
