import { z } from "zod";

export const checkoutSchema = z
  .object({
    kind: z.enum(["plus_plan", "credits_topup"]),
    // Number of top-up units ($4 / 1000 credits each). Ignored for plus_plan.
    quantity: z.number().int().min(1).max(100).optional(),
  })
  .strict();

export type CheckoutInputDto = z.infer<typeof checkoutSchema>;
