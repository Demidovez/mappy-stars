"use client";

import { useState, type ReactNode } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { useLocale } from "@/shared/lib/i18n";
import {
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";

import type { ImageElement } from "@/entities/project";

function FieldBlock({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

export function ImageFields({
  element,
  onConfigChange,
}: {
  element: ImageElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
}) {
  const { t } = useLocale();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const hasImage = Boolean(element.config.userImageId?.trim());
  const fit = element.config.objectFit === "contain" ? "contain" : "cover";

  return (
    <div className="flex flex-col gap-4">
      <FieldBlock label={t("inspectorImageSourceLabel")}>
        <Button
          type="button"
          variant="outline"
          className="w-full justify-center"
          onClick={() => setGalleryOpen(true)}
        >
          {hasImage
            ? t("inspectorImageChangeGallery")
            : t("inspectorImageChooseFromGallery")}
        </Button>
        {!hasImage ? (
          <p className="text-xs text-muted-foreground">
            {t("inspectorImageGalleryEmpty")}
          </p>
        ) : null}
      </FieldBlock>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">
          {t("inspectorImageObjectFitLabel")}
        </Label>
        <Select
          value={fit}
          onValueChange={(v) =>
            onConfigChange(element.id, {
              objectFit: v === "contain" ? "contain" : "cover",
            })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cover">
              {t("inspectorImageObjectFitCover")}
            </SelectItem>
            <SelectItem value="contain">
              {t("inspectorImageObjectFitContain")}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <UserImageGalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        onSelectImage={(imageId) =>
          onConfigChange(element.id, { userImageId: imageId })
        }
      />
    </div>
  );
}

export function ImageFieldsMulti({
  elements,
  onConfigChange,
}: {
  elements: ImageElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
}) {
  const { t } = useLocale();
  const ids = elements.map((e) => e.id);
  const [galleryOpen, setGalleryOpen] = useState(false);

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
  const fitU = pickStr((e) =>
    e.config.objectFit === "contain" ? "contain" : "cover",
  );
  const allHaveImage = imageIdU != null && imageIdU.trim() !== "";

  return (
    <div className="flex flex-col gap-4">
      <FieldBlock label={t("inspectorImageSourceLabel")}>
        <Button
          type="button"
          variant="outline"
          className="w-full justify-center"
          onClick={() => setGalleryOpen(true)}
        >
          {allHaveImage
            ? t("inspectorImageChangeGallery")
            : t("inspectorImageChooseFromGallery")}
        </Button>
        {!allHaveImage ? (
          <p className="text-xs text-muted-foreground">
            {t("inspectorImageGalleryEmpty")}
          </p>
        ) : null}
      </FieldBlock>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">
          {t("inspectorImageObjectFitLabel")}
        </Label>
        <Select
          value={fitU ?? "cover"}
          onValueChange={(v) =>
            patchAll({
              objectFit: v === "contain" ? "contain" : "cover",
            })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue
              placeholder={fitU == null ? t("inspectorMixedValues") : undefined}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cover">
              {t("inspectorImageObjectFitCover")}
            </SelectItem>
            <SelectItem value="contain">
              {t("inspectorImageObjectFitContain")}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <UserImageGalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        onSelectImage={(imageId) => patchAll({ userImageId: imageId })}
      />
    </div>
  );
}
