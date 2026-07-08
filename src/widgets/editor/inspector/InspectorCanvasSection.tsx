import { useCallback } from "react";

import { ColorInput } from "@/shared/ui";

import { InspectorPosterBackgroundFields, type PosterBackgroundField } from "./InspectorPosterBackgroundFields";
import { InspectorPosterSizeFields } from "./InspectorPosterSizeFields";
import { InspectorSectionCard } from "./InspectorSectionCard";
import { PosterBackgroundVisibilityButton } from "./PosterBackgroundVisibilityButton";
import { useInspectorColorPickerSession } from "./ui/InspectorColorPickerSessionProvider";

import type { InspectorSectionId } from "./inspector-section-targets";
import type { OnPosterCanvasSizeChange } from "../layout/editor-layout-types";
import type { EditorProject } from "@/entities/project";
import type { ApiUser } from "@/shared/api";

type InspectorCanvasSectionProps = {
  onPosterCanvasSizeChange: OnPosterCanvasSizeChange;
  project: EditorProject;
  user: ApiUser | null;
  highlightRequestId?: null | number;
  onBackgroundFieldChange: (field: PosterBackgroundField, value: boolean | null | number | string) => void;
  onSectionRefChange?: (sectionId: InspectorSectionId, node: HTMLDivElement | null) => void;
};

export const InspectorCanvasSection = ({
  project,
  user,
  onBackgroundFieldChange,
  onPosterCanvasSizeChange,
  highlightRequestId = null,
  onSectionRefChange,
}: InspectorCanvasSectionProps) => {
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
      <InspectorSectionCard
        highlightRequestId={highlightRequestId}
        onSectionRefChange={onSectionRefChange}
        sectionId="poster-size"
        title="Poster size"
      >
        <InspectorPosterSizeFields onPosterCanvasSizeChange={onPosterCanvasSizeChange} project={project} />
      </InspectorSectionCard>

      <InspectorSectionCard
        title="Background image"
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

      <InspectorSectionCard title="Background color">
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
