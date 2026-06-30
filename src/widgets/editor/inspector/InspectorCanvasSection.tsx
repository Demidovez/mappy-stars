import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { ColorInput } from "@/shared/ui";

import { InspectorPosterBackgroundFields, type PosterProjectField } from "./InspectorPosterBackgroundFields";
import { InspectorPosterSizeFields } from "./InspectorPosterSizeFields";
import { InspectorSectionCard } from "./InspectorSectionCard";
import { PosterBackgroundVisibilityButton } from "./PosterBackgroundVisibilityButton";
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

  const hasPosterBackgroundImage = Boolean(project.posterBackgroundUserImageId?.trim());
  const posterBackgroundImageVisible = project.posterBackgroundImageVisible !== false;

  const handleTogglePosterBackgroundVisibility = useCallback(() => {
    onProjectFieldChange("posterBackgroundImageVisible", !posterBackgroundImageVisible);
  }, [onProjectFieldChange, posterBackgroundImageVisible]);

  return (
    <>
      <InspectorSectionCard title={t("posterSizePresetLabel")}>
        <InspectorPosterSizeFields onPosterCanvasSizeChange={onPosterCanvasSizeChange} project={project} />
      </InspectorSectionCard>

      <InspectorSectionCard
        title={t("posterBackgroundImageLabel")}
        titleEnd={
          <PosterBackgroundVisibilityButton
            hasImage={hasPosterBackgroundImage}
            onToggle={handleTogglePosterBackgroundVisibility}
            visible={posterBackgroundImageVisible}
          />
        }
      >
        <InspectorPosterBackgroundFields onProjectFieldChange={onProjectFieldChange} project={project} user={user} />
      </InspectorSectionCard>

      <InspectorSectionCard title={t("backgroundColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          hideOpacity
          onChange={handleBackgroundColorChange}
          value={project.backgroundColor}
        />
      </InspectorSectionCard>
    </>
  );
};
