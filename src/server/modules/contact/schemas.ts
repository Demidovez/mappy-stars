import { z } from "zod";

export const submitContactSchema = z
  .object({
    contact: z.string().min(1).max(100),
    message: z.string().min(1).max(3000),
    locale: z.enum(["en", "ru"]).optional(),
  })
  .strict();

export type SubmitContactInput = z.infer<typeof submitContactSchema>;
