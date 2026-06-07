import { Eye, EyeOff } from "lucide-react";
import { useCallback, useState } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery/user-image-gallery-dialog";
import { useLocale } from "@/shared/lib/i18n";
import {
  POSTER_BACKGROUND_OBJECT_FITS,
  POSTER_BACKGROUND_OBJECT_POSITIONS,
  type PosterBackgroundObjectFit,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { Field } from "./ui/Field";
import { UserImageInspectorNameBar } from "./user-image/UserImageInspectorNameBar";
import { UserImageInspectorSwatch } from "./user-image/UserImageInspectorSwatch";
import { posterBackgroundFitTranslationKey, posterBackgroundPositionTranslationKey } from "./utils/poster-labels";

import type { EditorProject } from "@/entities/project";
import type { ApiUser } from "@/shared/api";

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

  const handleToggleVisibility = useCallback(() => {
    onProjectFieldChange("posterBackgroundImageVisible", !(project.posterBackgroundImageVisible !== false));
  }, [onProjectFieldChange, project.posterBackgroundImageVisible]);

  const handleOpenGallery = useCallback(() => {
    setPosterBackgroundGalleryOpen(true);
  }, []);

  const handleRemoveBackgroundImage = useCallback(() => {
    onProjectFieldChange("posterBackgroundUserImageId", null);
    onProjectFieldChange("posterBackgroundImageVisible", true);
  }, [onProjectFieldChange]);

  const handleObjectFitChange = useCallback(
    (v: string) => {
      onProjectFieldChange("posterBackgroundObjectFit", v as PosterBackgroundObjectFit);
    },
    [onProjectFieldChange],
  );

  const handleObjectPositionChange = useCallback(
    (v: string) => {
      onProjectFieldChange("posterBackgroundObjectPosition", v as PosterBackgroundObjectPosition);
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
      <Field
        label={t("posterBackgroundImageLabel")}
        labelEnd={
          hasPosterBackgroundImage ? (
            <Button
              aria-label={
                project.posterBackgroundImageVisible !== false
                  ? t("posterBackgroundImageVisibilityAriaHide")
                  : t("posterBackgroundImageVisibilityAriaShow")
              }
              aria-pressed={project.posterBackgroundImageVisible !== false}
              className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
              onClick={handleToggleVisibility}
              size="icon"
              type="button"
              variant="ghost"
            >
              {project.posterBackgroundImageVisible !== false ? (
                <Eye aria-hidden className="size-4" />
              ) : (
                <EyeOff aria-hidden className="size-4" />
              )}
            </Button>
          ) : null
        }
      >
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
                <Button
                  className="min-w-0 flex-1"
                  disabled={!user}
                  onClick={handleOpenGallery}
                  type="button"
                  variant="outline"
                >
                  {t("posterBackgroundChooseFromGallery")}
                </Button>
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
          <Select
            disabled={!hasPosterBackgroundImage}
            onValueChange={handleObjectPositionChange}
            value={project.posterBackgroundObjectPosition}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" avoidCollisions={false} position="popper" side="bottom" sideOffset={4}>
              {POSTER_BACKGROUND_OBJECT_POSITIONS.map((position) => (
                <SelectItem key={position} value={position}>
                  {t(posterBackgroundPositionTranslationKey(position))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
