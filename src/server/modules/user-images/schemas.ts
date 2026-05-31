import { z } from "zod";

export const updateUserImageSchema = z
  .object({
    displayName: z.string().min(1).max(255),
  })
  .strict();
