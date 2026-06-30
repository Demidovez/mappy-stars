import { useCallback, useState } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { useLocale } from "@/shared/lib/i18n";
import { POSTER_BACKGROUND_OBJECT_FITS } from "@/shared/lib/poster-background";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";
import { compactPrimaryButtonClass, PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { Field } from "./ui/Field";
import { ObjectPositionPicker } from "./ui/ObjectPositionPicker";
import { UserImageInspectorNameBar } from "./user-image/UserImageInspectorNameBar";
import { UserImageInspectorSwatch } from "./user-image/UserImageInspectorSwatch";
import { posterBackgroundFitTranslationKey } from "./utils/poster-labels";

import type { EditorProject } from "@/entities/project";
import type { ApiUser } from "@/shared/api";
import type { PosterBackgroundObjectPosition } from "@/shared/lib/poster-background";

export type PosterProjectField = keyof Pick<
  EditorProject,
  | "backgroundColor"
  | "posterBackgroundImageVisible"
  | "posterBackgroundObjectFit"
  | "posterBackgroundObjectPosition"
  | "posterBackgroundUserImageId"
  | "posterHeight"
  | "posterWidth"
>;

type InspectorPosterBackgroundFieldsProps = {
  project: EditorProject;
  user: ApiUser | null;
  onProjectFieldChange: (field: PosterProjectField, value: boolean | null | number | string) => void;
};

export const InspectorPosterBackgroundFields = ({
  project,
  user,
  onProjectFieldChange,
}: InspectorPosterBackgroundFieldsProps) => {
  const { t } = useLocale();
  const [posterBackgroundGalleryOpen, setPosterBackgroundGalleryOpen] = useState(false);
  const hasPosterBackgroundImage = Boolean(project.posterBackgroundUserImageId?.trim());

  const handleOpenGallery = useCallback(() => {
    setPosterBackgroundGalleryOpen(true);
  }, []);

  const handleRemoveBackgroundImage = useCallback(() => {
    onProjectFieldChange("posterBackgroundUserImageId", null);
    onProjectFieldChange("posterBackgroundImageVisible", true);
  }, [onProjectFieldChange]);

  const handleObjectFitChange = useCallback(
    (v: string) => {
      onProjectFieldChange("posterBackgroundObjectFit", v);
    },
    [onProjectFieldChange],
  );

  const handleObjectPositionChange = useCallback(
    (v: PosterBackgroundObjectPosition) => {
      onProjectFieldChange("posterBackgroundObjectPosition", v);
    },
    [onProjectFieldChange],
  );

  const handleSelectImage = useCallback(
    (imageId: string) => {
      onProjectFieldChange("posterBackgroundUserImageId", imageId);
      onProjectFieldChange("posterBackgroundImageVisible", true);
    },
    [onProjectFieldChange],
  );

  return (
    <>
      <Field label={t("posterBackgroundImageLabel")}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              canFetch={Boolean(user)}
              dimmed={hasPosterBackgroundImage && project.posterBackgroundImageVisible === false}
              onOpenGallery={handleOpenGallery}
              openGalleryAriaLabel={t("posterBackgroundSwatchOpenGalleryAria")}
              userImageId={project.posterBackgroundUserImageId}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!hasPosterBackgroundImage ? (
                <PrimaryButton
                  className={compactPrimaryButtonClass}
                  disabled={!user}
                  onClick={handleOpenGallery}
                  type="button"
                >
                  {t("posterBackgroundChooseFromGallery")}
                </PrimaryButton>
              ) : null}
              {hasPosterBackgroundImage && project.posterBackgroundUserImageId ? (
                <UserImageInspectorNameBar
                  canFetch={Boolean(user)}
                  fallbackNameKey="posterBackgroundImageNameFallback"
                  imageId={project.posterBackgroundUserImageId}
                  loadingLabelKey="posterBackgroundImageLoading"
                  onRemove={handleRemoveBackgroundImage}
                  removeAriaKey="posterBackgroundRemoveAria"
                  t={t}
                />
              ) : null}
            </div>
          </div>
          {!user ? <p className="text-xs text-muted-foreground">{t("posterBackgroundSignInHint")}</p> : null}
        </div>
      </Field>

      <Field label={t("posterBackgroundObjectFitLabel")}>
        <Select
          disabled={!hasPosterBackgroundImage}
          onValueChange={handleObjectFitChange}
          value={project.posterBackgroundObjectFit}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" avoidCollisions={false} position="popper" side="bottom" sideOffset={4}>
            {POSTER_BACKGROUND_OBJECT_FITS.map((fit) => (
              <SelectItem key={fit} value={fit}>
                {t(posterBackgroundFitTranslationKey(fit))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {project.posterBackgroundObjectFit !== "fill" ? (
        <Field label={t("posterBackgroundPositionLabel")}>
          <ObjectPositionPicker
            disabled={!hasPosterBackgroundImage}
            onValueChange={handleObjectPositionChange}
            value={project.posterBackgroundObjectPosition}
          />
        </Field>
      ) : null}

      <UserImageGalleryDialog
        onOpenChange={setPosterBackgroundGalleryOpen}
        onSelectImage={handleSelectImage}
        open={posterBackgroundGalleryOpen}
      />
    </>
  );
};
