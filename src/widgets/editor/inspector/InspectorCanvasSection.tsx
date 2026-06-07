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
  onPosterCanvasSizeChange: (posterWidth: number, posterHeight: number) => void;
  onProjectFieldChange: (field: PosterProjectField, value: boolean | null | number | string) => void;
};

export const InspectorCanvasSection = ({
  project,
  user,
  onProjectFieldChange,
  onPosterCanvasSizeChange,
}: InspectorCanvasSectionProps) => {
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

      <InspectorPosterSizeFields onPosterCanvasSizeChange={onPosterCanvasSizeChange} project={project} />

      <div aria-hidden className="-mx-4 h-px shrink-0 bg-border" />

      <InspectorPosterBackgroundFields onProjectFieldChange={onProjectFieldChange} project={project} user={user} />

      <div aria-hidden className="-mx-4 h-px shrink-0 bg-border" />

      <Field label={t("backgroundColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          hideOpacity
          onChange={handleBackgroundColorChange}
          value={project.backgroundColor}
        />
      </Field>
    </div>
  );
};
