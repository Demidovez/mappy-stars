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

type ImageFieldsProps = {
  element: ImageElement;
  user: ApiUser | null;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function ImageFields({ element, user, onConfigChange }: ImageFieldsProps) {
  const { t } = useLocale();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const hasImage = Boolean(element.config.userImageId?.trim());
  const canFetch = Boolean(user);
  const fit = element.config.objectFit;
  const position = element.config.objectPosition;

  const handleOpenGallery = useCallback(() => {
    setGalleryOpen(true);
  }, []);

  const handleRemoveImage = useCallback(() => {
    onConfigChange(element.id, {
      userImageId: "",
    });
  }, [element.id, onConfigChange]);

  const handleObjectFitChange = useCallback(
    (v: string) => {
      onConfigChange(element.id, {
        objectFit: v as PosterBackgroundObjectFit,
      });
    },
    [element.id, onConfigChange],
  );

  const handleObjectPositionChange = useCallback(
    (v: string) => {
      onConfigChange(element.id, {
        objectPosition: v as PosterBackgroundObjectPosition,
      });
    },
    [element.id, onConfigChange],
  );

  const handleSelectImage = useCallback(
    (imageId: string) => {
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
              userImageId={element.config.userImageId || null}
              canFetch={canFetch}
              onOpenGallery={handleOpenGallery}
              openGalleryAriaLabel={t("posterBackgroundSwatchOpenGalleryAria")}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!hasImage ? (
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
              {hasImage && element.config.userImageId ? (
                <UserImageInspectorNameBar
                  imageId={element.config.userImageId}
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
        <Select disabled={!hasImage} value={fit} onValueChange={handleObjectFitChange}>
          <SelectTrigger className="w-full">
            <SelectValue />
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

      {fit !== "fill" ? (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">{t("posterBackgroundPositionLabel")}</Label>
          <Select disabled={!hasImage} value={position} onValueChange={handleObjectPositionChange}>
            <SelectTrigger className="w-full">
              <SelectValue />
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
