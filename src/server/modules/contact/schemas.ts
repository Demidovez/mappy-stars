import { z } from "zod";

import { CONTACT_FORM_ORIGIN_VALUES } from "@/shared/lib/contact-form-origin";

export const submitContactSchema = z
  .object({
    // Honeypot: a hidden field real users never see or fill. A non-empty value marks a
    // bot and the service silently drops the submission. Declared so `.strict()` accepts it.
    company: z.string().max(200).optional(),
    contact: z.string().min(1).max(100),
    message: z.string().min(1).max(3000),
    origin: z.enum(CONTACT_FORM_ORIGIN_VALUES).optional(),
  })
  .strict();

export type SubmitContactInput = z.infer<typeof submitContactSchema>;
