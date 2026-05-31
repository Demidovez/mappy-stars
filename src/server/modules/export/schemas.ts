import { z } from "zod";

export const createExportSchema = z
  .object({
    format: z.enum(["png", "pdf"]),
  })
  .strict();

export type ExportFormat = z.infer<typeof createExportSchema>["format"];
