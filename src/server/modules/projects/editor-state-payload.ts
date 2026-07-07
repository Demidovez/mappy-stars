import { type EditorProject } from "@/entities/project/types";
import { listReusableCompletedFormats } from "@/server/db/repositories/export-jobs";
import { computeProjectContentSignature } from "@/server/modules/export/content-signature";
import { type ExportFormat } from "@/shared/lib/export-credit-pricing";

import { toEditorState } from "./project-serializers";

import type { ProjectRow } from "./types";

export type EditorStatePayload = EditorProject & {
  exportContentSignature: string;
  reusableExportFormats: ExportFormat[];
};

export async function buildEditorStatePayload(
  project: ProjectRow,
  options: { includeReusableFormats?: boolean } = {},
): Promise<EditorStatePayload> {
  const exportContentSignature = computeProjectContentSignature(project);
  const includeReusableFormats = options.includeReusableFormats ?? true;

  const reusableExportFormats = includeReusableFormats
    ? await listReusableCompletedFormats(project.id, exportContentSignature, project.updatedAt)
    : [];

  return {
    ...toEditorState(project),
    exportContentSignature,
    reusableExportFormats,
  };
}
