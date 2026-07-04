import { z } from "zod";

import { isValidAppwriteId } from "@/server/http/uuid";
import { POSTER_FORMAT_BASES, POSTER_MAX_EDGE_PX, POSTER_PRESET_CUSTOM_ID } from "@/shared/lib/poster-print";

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

/** A real poster has a handful of elements; cap generously to block abuse. */
export const MAX_PROJECT_ELEMENTS = 200;
/**
 * Serialized config size ceiling. Configs reference user images by id (no embedded
 * SVG/image blobs), so real projects are a few KB; 1 MB is ~100× headroom while
 * bounding an unbounded-config DoS. Guards both guest and authenticated writes.
 */
export const MAX_PROJECT_CONFIG_CHARS = 1_048_576;

export const projectConfigInputSchema = z
  .object({
    width: z.number().int().min(1).max(POSTER_MAX_EDGE_PX).optional(),
    height: z.number().int().min(1).max(POSTER_MAX_EDGE_PX).optional(),
    posterSizePresetId: posterSizePresetIdSchema.optional(),
    background: posterBackgroundInputSchema.optional(),
    elements: z.array(projectElementInputSchema).max(MAX_PROJECT_ELEMENTS).optional(),
  })
  .strict()
  .superRefine((config, ctx) => {
    if (JSON.stringify(config).length > MAX_PROJECT_CONFIG_CHARS) {
      ctx.addIssue({ code: "custom", message: "Project config is too large" });
    }
  });

export const updateEditorStateSchema = z
  .object({
    name: z.string().optional(),
    config: projectConfigInputSchema.optional(),
    /** ISO `updatedAt` of the version the client edited; server 409s if it moved (optimistic concurrency). */
    baseUpdatedAt: z.string().optional(),
  })
  .strict();

export type UpdateEditorStateInput = z.infer<typeof updateEditorStateSchema>;
