import { z } from "zod";

export const redeemPromoCodeSchema = z
  .object({
    code: z.string().min(3).max(32),
  })
  .strict();
