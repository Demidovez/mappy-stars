"use client";

import { useCallback, useState } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { useLocale } from "@/shared/lib/i18n";
import {
  POSTER_BACKGROUND_OBJECT_FITS,
  POSTER_BACKGROUND_OBJECT_POSITIONS,
  type PosterBackgroundObjectFit,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";
import { Button, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { InspectorImageFieldRow } from "../user-image/InspectorImageFieldRow";
import { UserImageInspectorNameBar } from "../user-image/UserImageInspectorNameBar";
import { UserImageInspectorSwatch } from "../user-image/UserImageInspectorSwatch";
import { posterBackgroundFitTranslationKey, posterBackgroundPositionTranslationKey } from "../utils/poster-labels";

import type { ImageElement } from "@/entities/project";
import type { ApiUser } from "@/shared/api/types";

type ImageFieldsMultiProps = {
  elements: ImageElement[];
  user: ApiUser | null;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function ImageFieldsMulti({ elements, user, onConfigChange }: ImageFieldsMultiProps) {
  const { t } = useLocale();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const canFetch = Boolean(user);

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [elements, onConfigChange],
  );

  const pickStr = (read: (e: ImageElement) => string) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const imageIdU = pickStr((e) => e.config.userImageId);
  const fitU = pickStr((e) => e.config.objectFit);
  const positionU = pickStr((e) => e.config.objectPosition);
  const allHaveImage = imageIdU != null && imageIdU.trim() !== "";
  const hasImage = elements.some((e) => Boolean(e.config.userImageId?.trim()));

  const handleOpenGallery = useCallback(() => {
    setGalleryOpen(true);
  }, []);

  const handleRemoveImage = useCallback(() => {
    patchAll({
      userImageId: "",
    });
  }, [patchAll]);

  const handleObjectFitChange = useCallback(
    (v: string) => {
      patchAll({
        objectFit: v as PosterBackgroundObjectFit,
      });
    },
    [patchAll],
  );

  const handleObjectPositionChange = useCallback(
    (v: string) => {
      patchAll({
        objectPosition: v as PosterBackgroundObjectPosition,
      });
    },
    [patchAll],
  );

  const handleSelectImage = useCallback(
    (imageId: string) => {
      patchAll({ userImageId: imageId });
    },
    [patchAll],
  );

  return (
    <div className="flex flex-col gap-4">
      <InspectorImageFieldRow label={t("inspectorImageLayerSectionLabel")}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              userImageId={allHaveImage ? imageIdU : null}
              canFetch={canFetch}
              onOpenGallery={handleOpenGallery}
              openGalleryAriaLabel={t("posterBackgroundSwatchOpenGalleryAria")}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!allHaveImage ? (
                <Button
                  type="button"
                  variant="outline"
                  className="min-w-0 flex-1"
                  disabled={!user}
                  onClick={handleOpenGallery}
                >
                  {t("posterBackgroundChooseFromGallery")}
                </Button>
              ) : null}
              {allHaveImage && imageIdU ? (
                <UserImageInspectorNameBar
                  imageId={imageIdU}
                  canFetch={canFetch}
                  loadingLabelKey="posterBackgroundImageLoading"
                  removeAriaKey="posterBackgroundRemoveAria"
                  fallbackNameKey="posterBackgroundImageNameFallback"
                  t={t}
                  onRemove={handleRemoveImage}
                />
              ) : null}
            </div>
          </div>
          {!user ? <p className="text-xs text-muted-foreground">{t("posterBackgroundSignInHint")}</p> : null}
        </div>
      </InspectorImageFieldRow>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">{t("inspectorImageObjectFitLabel")}</Label>
        <Select disabled={!hasImage} value={fitU ?? "cover"} onValueChange={handleObjectFitChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder={fitU == null ? t("inspectorMixedValues") : undefined} />
          </SelectTrigger>
          <SelectContent position="popper" side="bottom" sideOffset={4} align="start" avoidCollisions={false}>
            {POSTER_BACKGROUND_OBJECT_FITS.map((f) => (
              <SelectItem key={f} value={f}>
                {t(posterBackgroundFitTranslationKey(f))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {(fitU ?? "cover") !== "fill" ? (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">{t("posterBackgroundPositionLabel")}</Label>
          <Select disabled={!hasImage} value={positionU ?? "center"} onValueChange={handleObjectPositionChange}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={positionU == null ? t("inspectorMixedValues") : undefined} />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" sideOffset={4} align="start" avoidCollisions={false}>
              {POSTER_BACKGROUND_OBJECT_POSITIONS.map((p) => (
                <SelectItem key={p} value={p}>
                  {t(posterBackgroundPositionTranslationKey(p))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <UserImageGalleryDialog open={galleryOpen} onOpenChange={setGalleryOpen} onSelectImage={handleSelectImage} />
    </div>
  );
}
