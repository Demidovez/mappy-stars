import { z } from "zod";

export const createProjectTemplateSchema = z
  .object({
    sourceProjectId: z.string().min(1).max(64),
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(2000),
  })
  .strict();

export const updateProjectTemplateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(2000),
    disabled: z.boolean(),
  })
  .strict();

export type CreateProjectTemplateInput = z.infer<typeof createProjectTemplateSchema>;
export type UpdateProjectTemplateInput = z.infer<typeof updateProjectTemplateSchema>;
