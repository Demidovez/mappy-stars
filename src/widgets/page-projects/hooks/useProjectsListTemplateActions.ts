import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  type AdminProjectTemplate,
  createAdminProjectTemplate,
  deleteAdminProjectTemplate,
  listAdminProjectTemplates,
  type ProjectSummary,
  updateAdminProjectTemplate,
} from "@/shared/api";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { useIsAdmin } from "@/shared/lib/is-admin";
import { queryKeys } from "@/shared/lib/query-keys";
import { restoreBodyPointerEventsIfStuck } from "@/shared/lib/restore-body-pointer-events";

type TemplateSourceProject = Pick<ProjectSummary, "id" | "name">;

type TemplateDialogState =
  | { mode: "set"; project: TemplateSourceProject }
  | { mode: "update"; project: TemplateSourceProject; template: AdminProjectTemplate };

export function useProjectsListTemplateActions() {
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();
  const [dialogState, setDialogState] = useState<null | TemplateDialogState>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [disabled, setDisabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<null | string>(null);

  const adminTemplatesQuery = useQuery({
    queryKey: queryKeys.adminProjectTemplates,
    queryFn: listAdminProjectTemplates,
    enabled: isAdmin,
    staleTime: 30_000,
  });

  const templateBySourceProjectId = useMemo(() => {
    const map = new Map<string, AdminProjectTemplate>();

    for (const template of adminTemplatesQuery.data ?? []) {
      map.set(template.sourceProjectId, template);
    }

    return map;
  }, [adminTemplatesQuery.data]);

  const invalidateTemplateQueries = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.adminProjectTemplates }),
      queryClient.invalidateQueries({ queryKey: queryKeys.projectTemplates }),
    ]);
  }, [queryClient]);

  const closeDialog = useCallback(() => {
    setDialogState(null);
    setError(null);
    restoreBodyPointerEventsIfStuck();
  }, []);

  const handleTemplateDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        closeDialog();
      }
    },
    [closeDialog],
  );

  const handleCardTemplate = useCallback(
    (project: TemplateSourceProject) => {
      const existing = templateBySourceProjectId.get(project.id);

      if (existing) {
        setDialogState({ mode: "update", project, template: existing });
        setName(existing.name);
        setDescription(existing.description);
        setDisabled(existing.disabled);

        return;
      }

      setDialogState({ mode: "set", project });
      setName(project.name);
      setDescription("");
      setDisabled(false);
      setError(null);
    },
    [templateBySourceProjectId],
  );

  const handleNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  }, []);

  const handleDescriptionChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(event.target.value);
  }, []);

  const handleDisabledChange = useCallback((checked: boolean) => {
    setDisabled(checked);
  }, []);

  const handleCancel = useCallback(() => {
    closeDialog();
  }, [closeDialog]);

  const handleSave = useCallback(async () => {
    if (!dialogState) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (!trimmedName || !trimmedDescription) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      if (dialogState.mode === "set") {
        await createAdminProjectTemplate({
          sourceProjectId: dialogState.project.id,
          name: trimmedName,
          description: trimmedDescription,
        });
      } else {
        await updateAdminProjectTemplate(dialogState.template.id, {
          name: trimmedName,
          description: trimmedDescription,
          disabled,
        });
      }

      await invalidateTemplateQueries();
      closeDialog();
      toast.success(dialogState.mode === "set" ? "Template published" : "Template updated");
    } catch (err) {
      setError(resolveApiErrorMessage(err, "Could not save the template"));
    } finally {
      setSaving(false);
    }
  }, [closeDialog, description, dialogState, disabled, invalidateTemplateQueries, name]);

  const handleDelete = useCallback(async () => {
    if (dialogState?.mode !== "update") {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await deleteAdminProjectTemplate(dialogState.template.id);
      await invalidateTemplateQueries();
      closeDialog();
      toast.success("Template removed");
    } catch (err) {
      setError(resolveApiErrorMessage(err, "Could not delete the template"));
      toast.error(resolveApiErrorMessage(err, "Could not delete the template"), {
        description: resolveApiErrorDescription(err, "Could not delete the template"),
      });
    } finally {
      setSaving(false);
    }
  }, [closeDialog, dialogState, invalidateTemplateQueries]);

  const handleTemplateDeleteConfirmDismiss = useCallback(() => {
    setError(null);
  }, []);

  const resolveTemplateLabel = useCallback(
    (projectId: string) => {
      return templateBySourceProjectId.has(projectId) ? "Update Template" : "Set as Template";
    },
    [templateBySourceProjectId],
  );

  return {
    isAdmin,
    templateDialogError: error,
    templateDialogMode: dialogState?.mode ?? "set",
    templateDialogOpen: dialogState !== null,
    templateDescription: description,
    templateDisabled: disabled,
    templateName: name,
    templateSaving: saving,
    handleCardTemplate,
    handleTemplateCancel: handleCancel,
    handleTemplateDelete: handleDelete,
    handleTemplateDeleteConfirmDismiss,
    handleTemplateDescriptionChange: handleDescriptionChange,
    handleTemplateDialogOpenChange,
    handleTemplateDisabledChange: handleDisabledChange,
    handleTemplateNameChange: handleNameChange,
    handleTemplateSave: handleSave,
    resolveTemplateLabel,
  };
}
