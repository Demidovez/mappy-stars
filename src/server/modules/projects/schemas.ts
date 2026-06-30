import { z } from "zod";

import { projectConfigInputSchema } from "@/server/modules/editor/schemas";

export const createProjectSchema = z
  .object({
    name: z.string().max(120).optional(),
  })
  .strict();

export const updateProjectSchema = z
  .object({
    name: z.string().max(120).optional(),
    config: projectConfigInputSchema.optional(),
  })
  .strict();

export const claimGuestProjectSchema = z
  .object({
    guestToken: z.string().min(32),
  })
  .strict();

/** Query params arrive as strings; clientBake mirrors the old @Transform. */
export const starMapPreviewQuerySchema = z.object({
  config: z.string().min(1).max(24_000),
  clientBake: z.preprocess((v) => v === true || v === "true" || v === "1", z.boolean()).optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
