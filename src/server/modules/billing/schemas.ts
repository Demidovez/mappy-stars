import { z } from "zod";

import { MAX_TOPUP_QUANTITY } from "./credits-config";

export const checkoutSchema = z
  .object({
    kind: z.enum(["plus_plan", "credits_topup"]),
    // Freemius pricing tier id (preferred for credits_topup).
    pricingId: z.string().trim().min(1).optional(),
    // Legacy pack count for mock provider when pricingId is omitted.
    quantity: z.number().int().min(1).max(MAX_TOPUP_QUANTITY).optional(),
  })
  .strict()
  .refine((data) => data.kind !== "credits_topup" || data.pricingId !== undefined || data.quantity !== undefined, {
    message: "credits_topup requires pricingId or quantity",
  });

export const syncPurchaseSchema = z
  .object({
    licenseId: z.string().trim().min(1),
  })
  .strict();

export type CheckoutInputDto = z.infer<typeof checkoutSchema>;
export type SyncPurchaseInputDto = z.infer<typeof syncPurchaseSchema>;
