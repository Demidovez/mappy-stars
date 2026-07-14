import type { ProjectTemplateRow } from "@/server/db/types";

export type ProjectTemplateSummaryDto = {
  description: string;
  id: string;
  name: string;
  previewUrl: string;
  thumbUrl: string;
};

export type AdminProjectTemplateDto = ProjectTemplateSummaryDto & {
  disabled: boolean;
  sourceProjectId: string;
};

export function buildTemplateThumbUrl(templateId: string): string {
  return `/api/project-templates/${templateId}/thumb`;
}

export function buildTemplatePreviewUrl(templateId: string): string {
  return `/api/project-templates/${templateId}/preview`;
}

export function toProjectTemplateSummary(template: ProjectTemplateRow): ProjectTemplateSummaryDto {
  return {
    id: template.id,
    name: template.name,
    description: template.description,
    thumbUrl: buildTemplateThumbUrl(template.id),
    previewUrl: buildTemplatePreviewUrl(template.id),
  };
}

export function toAdminProjectTemplate(template: ProjectTemplateRow): AdminProjectTemplateDto {
  return {
    ...toProjectTemplateSummary(template),
    sourceProjectId: template.sourceProjectId,
    disabled: template.disabled,
  };
}
