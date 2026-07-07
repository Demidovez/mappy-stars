"use client";

import { useCallback, useState } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { imageLayerSupportsRasterControls } from "@/shared/lib/default-image-element";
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
  const { onOpenChange: onImageObjectFitOpenChange, open: imageObjectFitOpen } = useInspectorDropdownSession(
    INSPECTOR_DROPDOWN_IDS.imageObjectFit,
  );

  const [galleryOpen, setGalleryOpen] = useState(false);
  const hasUserImage = Boolean(element.config.userImageId.trim());
  const canAdjustRaster = imageLayerSupportsRasterControls(element.config.userImageId);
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
      <InspectorImageFieldRow label="Image">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              canFetch={canFetch}
              onOpenGallery={handleOpenGallery}
              openGalleryAriaLabel="Open gallery to choose or change the background image"
              userImageId={element.config.userImageId || null}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!hasUserImage ? (
                <PrimaryButton
                  className={compactPrimaryButtonClass}
                  disabled={!user}
                  onClick={handleOpenGallery}
                  type="button"
                >
                  Choose from gallery
                </PrimaryButton>
              ) : null}
              {hasUserImage && element.config.userImageId ? (
                <UserImageInspectorNameBar
                  canFetch={canFetch}
                  fallbackNameKey="Image"
                  imageId={element.config.userImageId}
                  loadingLabelKey="Loading name..."
                  onRemove={handleRemoveImage}
                  removeAriaKey="Remove background image"
                />
              ) : null}
            </div>
          </div>
          {!user ? (
            <p className="text-xs text-muted-foreground">
              Sign in to pick a background image from your uploaded gallery.
            </p>
          ) : null}
        </div>
      </InspectorImageFieldRow>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">Fit</Label>
        <Select
          disabled={!canAdjustRaster}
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
                {posterBackgroundFitTranslationKey(f)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {fit !== "fill" ? (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">Position</Label>
          <ObjectPositionPicker
            disabled={!canAdjustRaster}
            onValueChange={handleObjectPositionChange}
            value={position}
          />
        </div>
      ) : null}

      <UserImageGalleryDialog onOpenChange={setGalleryOpen} onSelectImage={handleSelectImage} open={galleryOpen} />
    </div>
  );
};
