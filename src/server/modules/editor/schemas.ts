import { z } from "zod";

import { isValidAppwriteId } from "@/server/http/uuid";
import { POSTER_FORMAT_BASES, POSTER_PRESET_CUSTOM_ID } from "@/shared/lib/poster-print";

import { POSTER_BACKGROUND_OBJECT_FITS, POSTER_BACKGROUND_OBJECT_POSITIONS } from "./poster-background";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** class-validator @IsHexColor accepts #RGB/#RGBA/#RRGGBB/#RRGGBBAA with optional `#`. */
export const hexColor = z.string().regex(/^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);

/** User gallery row ids are Appwrite `ID.unique()` values; allow null/empty to clear the background. */
export const optionalBgImageId = z
  .union([z.null(), z.string()])
  .optional()
  .refine((v) => v === null || v === undefined || v.trim() === "" || isValidAppwriteId(v), {
    message: "background.imageId must be a valid image id",
  });

export const posterBackgroundInputSchema = z
  .object({
    color: hexColor.optional(),
    imageId: optionalBgImageId,
    objectFit: z.enum(POSTER_BACKGROUND_OBJECT_FITS).optional(),
    objectPosition: z.enum(POSTER_BACKGROUND_OBJECT_POSITIONS).optional(),
    imageVisible: z.boolean().optional(),
  })
  .strict();

export const projectElementInputSchema = z
  .object({
    id: z.string().regex(UUID_RE).optional(),
    type: z.enum(["star-map", "date", "divider", "text", "coordinates", "canvas-frame", "image"]),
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

export const posterSizePresetIdSchema = z.enum([
  ...POSTER_FORMAT_BASES.map((spec) => spec.id),
  POSTER_PRESET_CUSTOM_ID,
]);

export const projectConfigInputSchema = z
  .object({
    width: z.number().int().min(1).max(100000).optional(),
    height: z.number().int().min(1).max(100000).optional(),
    posterSizePresetId: posterSizePresetIdSchema.optional(),
    background: posterBackgroundInputSchema.optional(),
    elements: z.array(projectElementInputSchema).optional(),
  })
  .strict();

export const updateEditorStateSchema = z
  .object({
    name: z.string().optional(),
    config: projectConfigInputSchema.optional(),
  })
  .strict();

export type UpdateEditorStateInput = z.infer<typeof updateEditorStateSchema>;
