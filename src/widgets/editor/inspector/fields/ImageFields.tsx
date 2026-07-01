"use client";

import { useCallback, useState } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { useLocale } from "@/shared/lib/i18n";
import { POSTER_BACKGROUND_OBJECT_FITS } from "@/shared/lib/poster-background";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";
import { compactPrimaryButtonClass, PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { INSPECTOR_DROPDOWN_IDS, useInspectorDropdownSession } from "../ui/InspectorDropdownSessionProvider";
import { ObjectPositionPicker } from "../ui/ObjectPositionPicker";
import { InspectorImageFieldRow } from "../user-image/InspectorImageFieldRow";
import { UserImageInspectorNameBar } from "../user-image/UserImageInspectorNameBar";
import { UserImageInspectorSwatch } from "../user-image/UserImageInspectorSwatch";
import { posterBackgroundFitTranslationKey } from "../utils/poster-labels";

import type { ImageElement } from "@/entities/project";
import type { ApiUser } from "@/shared/api/types";
import type { PosterBackgroundObjectPosition } from "@/shared/lib/poster-background";

type ImageFieldsProps = {
  element: ImageElement;
  user: ApiUser | null;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const ImageFields = ({ element, user, onConfigChange }: ImageFieldsProps) => {
  const { t } = useLocale();

  const { onOpenChange: onImageObjectFitOpenChange, open: imageObjectFitOpen } = useInspectorDropdownSession(
    INSPECTOR_DROPDOWN_IDS.imageObjectFit,
  );

  const [galleryOpen, setGalleryOpen] = useState(false);
  const hasImage = Boolean(element.config.userImageId.trim());
  const canFetch = Boolean(user);
  const fit = element.config.objectFit;
  const position = element.config.objectPosition;

  const handleOpenGallery = useCallback(() => {
    trackUmamiEvent("image_layer_gallery_open");
    setGalleryOpen(true);
  }, []);

  const handleRemoveImage = useCallback(() => {
    trackUmamiEvent("image_layer_remove");
    onConfigChange(element.id, {
      userImageId: "",
    });
  }, [element.id, onConfigChange]);

  const handleObjectFitChange = useCallback(
    (v: string) => {
      onConfigChange(element.id, {
        objectFit: v,
      });
    },
    [element.id, onConfigChange],
  );

  const handleObjectPositionChange = useCallback(
    (v: PosterBackgroundObjectPosition) => {
      onConfigChange(element.id, {
        objectPosition: v,
      });
    },
    [element.id, onConfigChange],
  );

  const handleSelectImage = useCallback(
    (imageId: string) => {
      trackUmamiEvent("image_layer_select");
      onConfigChange(element.id, {
        userImageId: imageId,
      });
    },
    [element.id, onConfigChange],
  );

  return (
    <div className="flex flex-col gap-4">
      <InspectorImageFieldRow label={t("inspectorImageLayerSectionLabel")}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              canFetch={canFetch}
              onOpenGallery={handleOpenGallery}
              openGalleryAriaLabel={t("posterBackgroundSwatchOpenGalleryAria")}
              userImageId={element.config.userImageId || null}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!hasImage ? (
                <PrimaryButton
                  className={compactPrimaryButtonClass}
                  disabled={!user}
                  onClick={handleOpenGallery}
                  type="button"
                >
                  {t("posterBackgroundChooseFromGallery")}
                </PrimaryButton>
              ) : null}
              {hasImage && element.config.userImageId ? (
                <UserImageInspectorNameBar
                  canFetch={canFetch}
                  fallbackNameKey="posterBackgroundImageNameFallback"
                  imageId={element.config.userImageId}
                  loadingLabelKey="posterBackgroundImageLoading"
                  onRemove={handleRemoveImage}
                  removeAriaKey="posterBackgroundRemoveAria"
                  t={t}
                />
              ) : null}
            </div>
          </div>
          {!user ? <p className="text-xs text-muted-foreground">{t("posterBackgroundSignInHint")}</p> : null}
        </div>
      </InspectorImageFieldRow>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">{t("inspectorImageObjectFitLabel")}</Label>
        <Select
          disabled={!hasImage}
          onOpenChange={onImageObjectFitOpenChange}
          onValueChange={handleObjectFitChange}
          open={imageObjectFitOpen}
          value={fit}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" avoidCollisions={false} position="popper" side="bottom" sideOffset={4}>
            {POSTER_BACKGROUND_OBJECT_FITS.map((f) => (
              <SelectItem key={f} value={f}>
                {t(posterBackgroundFitTranslationKey(f))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {fit !== "fill" ? (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">{t("posterBackgroundPositionLabel")}</Label>
          <ObjectPositionPicker disabled={!hasImage} onValueChange={handleObjectPositionChange} value={position} />
        </div>
      ) : null}

      <UserImageGalleryDialog onOpenChange={setGalleryOpen} onSelectImage={handleSelectImage} open={galleryOpen} />
    </div>
  );
};
