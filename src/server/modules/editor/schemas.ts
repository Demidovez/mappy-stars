import { z } from "zod";

import {
  POSTER_BACKGROUND_OBJECT_FITS,
  POSTER_BACKGROUND_OBJECT_POSITIONS,
} from "./poster-background";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** class-validator @IsHexColor accepts #RGB/#RGBA/#RRGGBB/#RRGGBBAA with optional `#`. */
export const hexColor = z
  .string()
  .regex(/^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);

/** Mirrors ValidateIf + @IsUUID: only enforce uuid when a non-empty string is provided. */
export const optionalBgImageId = z
  .union([z.null(), z.string()])
  .optional()
  .refine((v) => v == null || v.trim() === "" || UUID_RE.test(v), {
    message: "posterBackgroundUserImageId must be a UUID",
  });

export const projectElementInputSchema = z
  .object({
    id: z.string().regex(UUID_RE).optional(),
    type: z.enum([
      "star-map",
      "date",
      "divider",
      "text",
      "coordinates",
      "canvas-frame",
      "image",
    ]),
    name: z.string().optional(),
    x: z.number(),
    y: z.number(),
    width: z.number(),
    height: z.number(),
    rotation: z.number().optional(),
    locked: z.boolean().optional(),
    visible: z.boolean().optional(),
    config: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export const updateEditorStateSchema = z
  .object({
    name: z.string().optional(),
    description: z.string().optional(),
    posterWidth: z.number().int().min(1).max(100000).optional(),
    posterHeight: z.number().int().min(1).max(100000).optional(),
    backgroundColor: hexColor.optional(),
    posterBackgroundUserImageId: optionalBgImageId,
    posterBackgroundObjectFit: z.enum(POSTER_BACKGROUND_OBJECT_FITS).optional(),
    posterBackgroundObjectPosition: z
      .enum(POSTER_BACKGROUND_OBJECT_POSITIONS)
      .optional(),
    posterBackgroundImageVisible: z.boolean().optional(),
    elements: z.array(projectElementInputSchema).optional(),
  })
  .strict();

export type UpdateEditorStateInput = z.infer<typeof updateEditorStateSchema>;
