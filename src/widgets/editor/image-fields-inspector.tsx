"use client";

import { useState } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { useLocale } from "@/shared/lib/i18n";
import {
  POSTER_BACKGROUND_OBJECT_FITS,
  POSTER_BACKGROUND_OBJECT_POSITIONS,
  type PosterBackgroundObjectFit,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";
import {
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";

import {
  InspectorImageFieldRow,
  UserImageInspectorNameBar,
  UserImageInspectorSwatch,
} from "./user-image-inspector-widgets";

import type { ImageElement } from "@/entities/project";
import type { ApiUser } from "@/shared/api/types";

function posterBackgroundFitTranslationKey(
  fit: PosterBackgroundObjectFit,
): string {
  if (fit === "contain") {
    return "posterBackgroundObjectFitContain";
  }

  if (fit === "fill") {
    return "posterBackgroundObjectFitFill";
  }

  return "posterBackgroundObjectFitCover";
}

function posterBackgroundPositionTranslationKey(
  position: PosterBackgroundObjectPosition,
): string {
  const keys: Record<PosterBackgroundObjectPosition, string> = {
    center: "posterBackgroundPositionCenter",
    top: "posterBackgroundPositionTop",
    bottom: "posterBackgroundPositionBottom",
    left: "posterBackgroundPositionLeft",
    right: "posterBackgroundPositionRight",
    topLeft: "posterBackgroundPositionTopLeft",
    topRight: "posterBackgroundPositionTopRight",
    bottomLeft: "posterBackgroundPositionBottomLeft",
    bottomRight: "posterBackgroundPositionBottomRight",
  };

  return keys[position];
}

export function ImageFields({
  element,
  user,
  onConfigChange,
}: {
  element: ImageElement;
  user: ApiUser | null;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
}) {
  const { t } = useLocale();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const hasImage = Boolean(element.config.userImageId?.trim());
  const canFetch = Boolean(user);
  const fit = element.config.objectFit;
  const position = element.config.objectPosition;

  return (
    <div className="flex flex-col gap-4">
      <InspectorImageFieldRow label={t("inspectorImageLayerSectionLabel")}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              userImageId={element.config.userImageId || null}
              canFetch={canFetch}
              onOpenGallery={() => setGalleryOpen(true)}
              openGalleryAriaLabel={t("posterBackgroundSwatchOpenGalleryAria")}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!hasImage ? (
                <Button
                  type="button"
                  variant="outline"
                  className="min-w-0 flex-1"
                  disabled={!user}
                  onClick={() => setGalleryOpen(true)}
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
                  onRemove={() => {
                    onConfigChange(element.id, {
                      userImageId: "",
                    });
                  }}
                />
              ) : null}
            </div>
          </div>
          {!user ? (
            <p className="text-xs text-muted-foreground">
              {t("posterBackgroundSignInHint")}
            </p>
          ) : null}
        </div>
      </InspectorImageFieldRow>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">
          {t("inspectorImageObjectFitLabel")}
        </Label>
        <Select
          disabled={!hasImage}
          value={fit}
          onValueChange={(v) =>
            onConfigChange(element.id, {
              objectFit: v as PosterBackgroundObjectFit,
            })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            position="popper"
            side="bottom"
            sideOffset={4}
            align="start"
            avoidCollisions={false}
          >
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
          <Label className="text-xs text-muted-foreground">
            {t("posterBackgroundPositionLabel")}
          </Label>
          <Select
            disabled={!hasImage}
            value={position}
            onValueChange={(v) =>
              onConfigChange(element.id, {
                objectPosition: v as PosterBackgroundObjectPosition,
              })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent
              position="popper"
              side="bottom"
              sideOffset={4}
              align="start"
              avoidCollisions={false}
            >
              {POSTER_BACKGROUND_OBJECT_POSITIONS.map((p) => (
                <SelectItem key={p} value={p}>
                  {t(posterBackgroundPositionTranslationKey(p))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <UserImageGalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        onSelectImage={(imageId) => {
          onConfigChange(element.id, {
            userImageId: imageId,
          });
        }}
      />
    </div>
  );
}

export function ImageFieldsMulti({
  elements,
  user,
  onConfigChange,
}: {
  elements: ImageElement[];
  user: ApiUser | null;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
}) {
  const { t } = useLocale();
  const ids = elements.map((e) => e.id);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const canFetch = Boolean(user);

  const patchAll = (patch: Record<string, unknown>) => {
    for (const id of ids) {
      onConfigChange(id, patch);
    }
  };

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

  return (
    <div className="flex flex-col gap-4">
      <InspectorImageFieldRow label={t("inspectorImageLayerSectionLabel")}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              userImageId={allHaveImage ? imageIdU : null}
              canFetch={canFetch}
              onOpenGallery={() => setGalleryOpen(true)}
              openGalleryAriaLabel={t("posterBackgroundSwatchOpenGalleryAria")}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!allHaveImage ? (
                <Button
                  type="button"
                  variant="outline"
                  className="min-w-0 flex-1"
                  disabled={!user}
                  onClick={() => setGalleryOpen(true)}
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
                  onRemove={() => {
                    patchAll({
                      userImageId: "",
                    });
                  }}
                />
              ) : null}
            </div>
          </div>
          {!user ? (
            <p className="text-xs text-muted-foreground">
              {t("posterBackgroundSignInHint")}
            </p>
          ) : null}
        </div>
      </InspectorImageFieldRow>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">
          {t("inspectorImageObjectFitLabel")}
        </Label>
        <Select
          disabled={!hasImage}
          value={fitU ?? "cover"}
          onValueChange={(v) =>
            patchAll({
              objectFit: v as PosterBackgroundObjectFit,
            })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue
              placeholder={fitU == null ? t("inspectorMixedValues") : undefined}
            />
          </SelectTrigger>
          <SelectContent
            position="popper"
            side="bottom"
            sideOffset={4}
            align="start"
            avoidCollisions={false}
          >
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
          <Label className="text-xs text-muted-foreground">
            {t("posterBackgroundPositionLabel")}
          </Label>
          <Select
            disabled={!hasImage}
            value={positionU ?? "center"}
            onValueChange={(v) =>
              patchAll({
                objectPosition: v as PosterBackgroundObjectPosition,
              })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue
                placeholder={
                  positionU == null ? t("inspectorMixedValues") : undefined
                }
              />
            </SelectTrigger>
            <SelectContent
              position="popper"
              side="bottom"
              sideOffset={4}
              align="start"
              avoidCollisions={false}
            >
              {POSTER_BACKGROUND_OBJECT_POSITIONS.map((p) => (
                <SelectItem key={p} value={p}>
                  {t(posterBackgroundPositionTranslationKey(p))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <UserImageGalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        onSelectImage={(imageId) => patchAll({ userImageId: imageId })}
      />
    </div>
  );
}
