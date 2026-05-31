import { z } from "zod";

import {
  POSTER_BACKGROUND_OBJECT_FITS,
  POSTER_BACKGROUND_OBJECT_POSITIONS,
} from "@/server/modules/editor/poster-background";
import { hexColor, optionalBgImageId } from "@/server/modules/editor/schemas";

export const createProjectSchema = z
  .object({
    name: z.string().max(120).optional(),
    description: z.string().max(300).optional(),
  })
  .strict();

export const updateProjectSchema = z
  .object({
    name: z.string().max(120).optional(),
    description: z.string().max(300).optional(),
    posterWidth: z.number().int().min(1).max(100000).optional(),
    posterHeight: z.number().int().min(1).max(100000).optional(),
    backgroundColor: hexColor.optional(),
    posterBackgroundUserImageId: optionalBgImageId,
    posterBackgroundObjectFit: z.enum(POSTER_BACKGROUND_OBJECT_FITS).optional(),
    posterBackgroundObjectPosition: z
      .enum(POSTER_BACKGROUND_OBJECT_POSITIONS)
      .optional(),
    posterBackgroundImageVisible: z.boolean().optional(),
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
  clientBake: z
    .preprocess((v) => v === true || v === "true" || v === "1", z.boolean())
    .optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
