import { useCallback, useState } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { useLocale } from "@/shared/lib/i18n";
import { POSTER_BACKGROUND_OBJECT_FITS } from "@/shared/lib/poster-background";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";
import { compactPrimaryButtonClass, PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { Field } from "./ui/Field";
import { INSPECTOR_DROPDOWN_IDS, useInspectorDropdownSession } from "./ui/InspectorDropdownSessionProvider";
import { ObjectPositionPicker } from "./ui/ObjectPositionPicker";
import { UserImageInspectorNameBar } from "./user-image/UserImageInspectorNameBar";
import { UserImageInspectorSwatch } from "./user-image/UserImageInspectorSwatch";
import { posterBackgroundFitTranslationKey } from "./utils/poster-labels";

import type { EditorProject, PosterBackgroundField } from "@/entities/project/types";
import type { ApiUser } from "@/shared/api";
import type { PosterBackgroundObjectPosition } from "@/shared/lib/poster-background";

export type { PosterBackgroundField };

type InspectorPosterBackgroundFieldsProps = {
  project: EditorProject;
  user: ApiUser | null;
  onBackgroundFieldChange: (field: PosterBackgroundField, value: boolean | null | number | string) => void;
};

export const InspectorPosterBackgroundFields = ({
  project,
  user,
  onBackgroundFieldChange,
}: InspectorPosterBackgroundFieldsProps) => {
  const { t } = useLocale();

  const { onOpenChange: onPosterBackgroundFitOpenChange, open: posterBackgroundFitOpen } = useInspectorDropdownSession(
    INSPECTOR_DROPDOWN_IDS.posterBackgroundFit,
  );

  const [posterBackgroundGalleryOpen, setPosterBackgroundGalleryOpen] = useState(false);
  const hasPosterBackgroundImage = Boolean(project.config.background.imageId?.trim());

  const handleOpenGallery = useCallback(() => {
    setPosterBackgroundGalleryOpen(true);
  }, []);

  const handleRemoveBackgroundImage = useCallback(() => {
    onBackgroundFieldChange("imageId", null);
    onBackgroundFieldChange("imageVisible", true);
  }, [onBackgroundFieldChange]);

  const handleObjectFitChange = useCallback(
    (v: string) => {
      onBackgroundFieldChange("objectFit", v);
    },
    [onBackgroundFieldChange],
  );

  const handleObjectPositionChange = useCallback(
    (v: PosterBackgroundObjectPosition) => {
      onBackgroundFieldChange("objectPosition", v);
    },
    [onBackgroundFieldChange],
  );

  const handleSelectImage = useCallback(
    (imageId: string) => {
      onBackgroundFieldChange("imageId", imageId);
      onBackgroundFieldChange("imageVisible", true);
    },
    [onBackgroundFieldChange],
  );

  return (
    <>
      <Field label={t("posterBackgroundImageLabel")}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              canFetch={Boolean(user)}
              dimmed={hasPosterBackgroundImage && project.config.background.imageVisible === false}
              onOpenGallery={handleOpenGallery}
              openGalleryAriaLabel={t("posterBackgroundSwatchOpenGalleryAria")}
              userImageId={project.config.background.imageId}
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
              {hasPosterBackgroundImage && project.config.background.imageId ? (
                <UserImageInspectorNameBar
                  canFetch={Boolean(user)}
                  fallbackNameKey="posterBackgroundImageNameFallback"
                  imageId={project.config.background.imageId}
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
          onOpenChange={onPosterBackgroundFitOpenChange}
          onValueChange={handleObjectFitChange}
          open={posterBackgroundFitOpen}
          value={project.config.background.objectFit}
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

      {project.config.background.objectFit !== "fill" ? (
        <Field label={t("posterBackgroundPositionLabel")}>
          <ObjectPositionPicker
            disabled={!hasPosterBackgroundImage}
            onValueChange={handleObjectPositionChange}
            value={project.config.background.objectPosition}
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
