import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { ColorInput } from "@/shared/ui";

import { InspectorPosterBackgroundFields, type PosterBackgroundField } from "./InspectorPosterBackgroundFields";
import { InspectorPosterSizeFields } from "./InspectorPosterSizeFields";
import { InspectorSectionCard } from "./InspectorSectionCard";
import { PosterBackgroundVisibilityButton } from "./PosterBackgroundVisibilityButton";
import { useInspectorColorPickerSession } from "./ui/InspectorColorPickerSessionProvider";

import type { OnPosterCanvasSizeChange } from "../layout/editor-layout-types";
import type { EditorProject } from "@/entities/project";
import type { ApiUser } from "@/shared/api";

type InspectorCanvasSectionProps = {
  onPosterCanvasSizeChange: OnPosterCanvasSizeChange;
  project: EditorProject;
  user: ApiUser | null;
  onBackgroundFieldChange: (field: PosterBackgroundField, value: boolean | null | number | string) => void;
};

export const InspectorCanvasSection = ({
  project,
  user,
  onBackgroundFieldChange,
  onPosterCanvasSizeChange,
}: InspectorCanvasSectionProps) => {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleBackgroundColorChange = useCallback(
    (next: string) => {
      onBackgroundFieldChange("color", next);
    },
    [onBackgroundFieldChange],
  );

  const hasPosterBackgroundImage = Boolean(project.config.background.imageId?.trim());
  const posterBackgroundImageVisible = project.config.background.imageVisible !== false;

  const handleTogglePosterBackgroundVisibility = useCallback(() => {
    onBackgroundFieldChange("imageVisible", !posterBackgroundImageVisible);
  }, [onBackgroundFieldChange, posterBackgroundImageVisible]);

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
        <InspectorPosterBackgroundFields
          onBackgroundFieldChange={onBackgroundFieldChange}
          project={project}
          user={user}
        />
      </InspectorSectionCard>

      <InspectorSectionCard title={t("backgroundColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          hideOpacity
          onChange={handleBackgroundColorChange}
          value={project.config.background.color}
        />
      </InspectorSectionCard>
    </>
  );
};
