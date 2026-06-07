import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { ColorInput } from "@/shared/ui";

import { InspectorPosterBackgroundFields, type PosterProjectField } from "./InspectorPosterBackgroundFields";
import { InspectorPosterSizeFields } from "./InspectorPosterSizeFields";
import { Field } from "./ui/Field";
import { useInspectorColorPickerSession } from "./ui/InspectorColorPickerSessionProvider";

import type { EditorProject } from "@/entities/project";
import type { ApiUser } from "@/shared/api";

type InspectorCanvasSectionProps = {
  project: EditorProject;
  user: ApiUser | null;
  onProjectFieldChange: (field: PosterProjectField, value: string | number | null | boolean) => void;
  onPosterCanvasSizeChange: (posterWidth: number, posterHeight: number) => void;
};

export function InspectorCanvasSection({
  project,
  user,
  onProjectFieldChange,
  onPosterCanvasSizeChange,
}: InspectorCanvasSectionProps) {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleBackgroundColorChange = useCallback(
    (next: string) => {
      onProjectFieldChange("backgroundColor", next);
    },
    [onProjectFieldChange],
  );

  return (
    <div className="flex flex-col gap-4 px-4">
      <div className="flex min-h-8 min-w-0 items-center gap-2">
        <h3 className="font-semibold leading-none text-foreground">{t("inspectorCanvasSection")}</h3>
      </div>

      <InspectorPosterSizeFields project={project} onPosterCanvasSizeChange={onPosterCanvasSizeChange} />

      <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

      <InspectorPosterBackgroundFields project={project} user={user} onProjectFieldChange={onProjectFieldChange} />

      <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

      <Field label={t("backgroundColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          hideOpacity
          value={project.backgroundColor}
          onChange={handleBackgroundColorChange}
        />
      </Field>
    </div>
  );
}
