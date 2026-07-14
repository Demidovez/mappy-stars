import { z } from "zod";

import { projectConfigInputSchema } from "@/server/modules/editor/schemas";

export const createProjectSchema = z
  .object({
    name: z.string().max(120).optional(),
    variant: z.enum(["blank", "base"]).optional(),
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

/**
 * Body for the star-map render POST. The client sends `{}` (the render uses the saved
 * element config); these optional geometry fields are the only overrides the renderer
 * reads, and `.strict()` rejects anything unexpected — restoring the validate-everything
 * contract this route previously bypassed. lat/lon/timezone accept a numeric string too,
 * matching the renderer's lenient coercion.
 */
export const starMapRenderOverridesSchema = z
  .object({
    date: z.string().max(20).optional(),
    lang: z.string().max(16).optional(),
    lat: z.union([z.number(), z.string().max(32)]).optional(),
    lon: z.union([z.number(), z.string().max(32)]).optional(),
    shape: z.string().max(16).optional(),
    time: z.string().max(20).optional(),
    timezone: z.union([z.number(), z.string().max(32)]).optional(),
  })
  .strict();

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
