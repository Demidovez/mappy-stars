"use client";

import { useCallback, useState } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { imageLayerSupportsRasterControls } from "@/shared/lib/default-image-element";
import { POSTER_BACKGROUND_OBJECT_FITS } from "@/shared/lib/poster-background";
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";
import { compactPrimaryButtonClass, PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { INSPECTOR_DROPDOWN_IDS, useInspectorDropdownSession } from "../ui/InspectorDropdownSessionProvider";
import { ObjectPositionPicker } from "../ui/ObjectPositionPicker";
import { InspectorImageFieldRow } from "../user-image/InspectorImageFieldRow";
import { UserImageInspectorNameBar } from "../user-image/UserImageInspectorNameBar";
import { UserImageInspectorSwatch } from "../user-image/UserImageInspectorSwatch";
import { pickUniform } from "../utils/pick-uniform";
import { posterBackgroundFitTranslationKey } from "../utils/poster-labels";

import type { ImageElement } from "@/entities/project";
import type { ApiUser } from "@/shared/api/types";
import type { PosterBackgroundObjectPosition } from "@/shared/lib/poster-background";

type ImageFieldsMultiProps = {
  elements: ImageElement[];
  user: ApiUser | null;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const ImageFieldsMulti = ({ elements, user, onConfigChange }: ImageFieldsMultiProps) => {
  const { onOpenChange: onImageObjectFitOpenChange, open: imageObjectFitOpen } = useInspectorDropdownSession(
    INSPECTOR_DROPDOWN_IDS.imageObjectFitMulti,
  );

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

  const imageIdU = pickUniform(elements, (e) => e.config.userImageId);
  const fitU = pickUniform(elements, (e) => e.config.objectFit);
  const positionU = pickUniform(elements, (e) => e.config.objectPosition);
  const allHaveImage = imageIdU !== null && imageIdU.trim() !== "";
  const canAdjustRaster = elements.some((element) => imageLayerSupportsRasterControls(element.config.userImageId));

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
        objectFit: v,
      });
    },
    [patchAll],
  );

  const handleObjectPositionChange = useCallback(
    (v: PosterBackgroundObjectPosition) => {
      patchAll({
        objectPosition: v,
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
      <InspectorImageFieldRow label="Image">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              canFetch={canFetch}
              onOpenGallery={handleOpenGallery}
              openGalleryAriaLabel="Open gallery to choose or change the background image"
              userImageId={allHaveImage ? imageIdU : null}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!allHaveImage ? (
                <PrimaryButton
                  className={compactPrimaryButtonClass}
                  disabled={!user}
                  onClick={handleOpenGallery}
                  type="button"
                >
                  Choose from gallery
                </PrimaryButton>
              ) : null}
              {allHaveImage && imageIdU ? (
                <UserImageInspectorNameBar
                  canFetch={canFetch}
                  fallbackNameKey="Image"
                  imageId={imageIdU}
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
          value={fitU ?? "cover"}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder={fitU === null ? "Various" : undefined} />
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

      {(fitU ?? "cover") !== "fill" ? (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">Position</Label>
          <ObjectPositionPicker
            disabled={!canAdjustRaster}
            onValueChange={handleObjectPositionChange}
            triggerLabel={positionU === null ? "Various" : undefined}
            value={positionU ?? "center"}
          />
        </div>
      ) : null}

      <UserImageGalleryDialog onOpenChange={setGalleryOpen} onSelectImage={handleSelectImage} open={galleryOpen} />
    </div>
  );
};
