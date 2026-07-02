"use client";

import { useCallback } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { type DividerBuiltinShapeId, isDividerBuiltinShapeId } from "@/shared/lib/divider-shapes/catalog";
import { coerceDividerCustomShape, type DividerCustomShapeSource } from "@/shared/lib/divider-shapes/custom-shape";
import { useLocale } from "@/shared/lib/i18n";
import { compactPrimaryButtonClass, PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { Field } from "../ui/Field";
import { UserImageInspectorNameBar } from "../user-image/UserImageInspectorNameBar";
import { UserImageInspectorSwatch } from "../user-image/UserImageInspectorSwatch";

import { DividerBuiltinShapeSelect } from "./DividerBuiltinShapeSelect";
import { useDividerCustomShapeGallery } from "./useDividerCustomShapeGallery";

import type { ApiUser } from "@/shared/api/types";

const DIVIDER_SHAPE_GALLERY_TYPES = ["svg"] as const;

type DividerCustomShapePickerProps = {
  customShape: DividerCustomShapeSource;
  user: ApiUser | null;
  onCustomShapeChange: (customShape: DividerCustomShapeSource) => void;
  onBlur?: () => void;
};

export const DividerCustomShapePicker = ({
  customShape,
  onBlur,
  onCustomShapeChange,
  user,
}: DividerCustomShapePickerProps) => {
  const { t } = useLocale();
  const resolvedCustomShape = coerceDividerCustomShape(customShape);
  const canFetch = Boolean(user);

  const {
    galleryOpen,
    handleOpenGallery,
    handleRemoveUserShape,
    handleSelectImage,
    isSelecting,
    selectError,
    setGalleryOpen,
  } = useDividerCustomShapeGallery({
    onBlur,
    onCustomShapeChange,
    user,
  });

  const handleSelectBuiltin = useCallback(
    (builtinId: DividerBuiltinShapeId) => {
      onCustomShapeChange({ kind: "builtin", builtinId });
      onBlur?.();
    },
    [onBlur, onCustomShapeChange],
  );

  const selectedBuiltinId =
    resolvedCustomShape.kind === "builtin" && isDividerBuiltinShapeId(resolvedCustomShape.builtinId)
      ? resolvedCustomShape.builtinId
      : null;

  const hasUserShape = resolvedCustomShape.kind === "user";
  const userImageId = hasUserShape ? resolvedCustomShape.userImageId : null;

  return (
    <Field label={t("dividerCustomShape")}>
      <div className="flex flex-col gap-3 pb-2">
        <DividerBuiltinShapeSelect
          hasUserShape={hasUserShape}
          onBlur={onBlur}
          onSelect={handleSelectBuiltin}
          selectedBuiltinId={selectedBuiltinId}
        />

        <div aria-hidden className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          <span>{t("dividerCustomShapeOrSeparator")}</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              canFetch={canFetch}
              onOpenGallery={handleOpenGallery}
              openGalleryAriaLabel={t("dividerCustomShapeSwatchOpenGalleryAria")}
              userImageId={userImageId}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!hasUserShape ? (
                <PrimaryButton
                  className={compactPrimaryButtonClass}
                  disabled={!user || isSelecting}
                  loading={isSelecting}
                  onClick={handleOpenGallery}
                  type="button"
                >
                  {t("dividerCustomShapeChooseFromGallery")}
                </PrimaryButton>
              ) : null}
              {hasUserShape && userImageId ? (
                <UserImageInspectorNameBar
                  canFetch={canFetch}
                  fallbackNameKey="dividerCustomShapeGalleryNameFallback"
                  imageId={userImageId}
                  loadingLabelKey="dividerCustomShapeGalleryNameLoading"
                  onRemove={handleRemoveUserShape}
                  removeAriaKey="dividerCustomShapeGalleryRemoveAria"
                  t={t}
                />
              ) : null}
            </div>
          </div>
          {!user ? <p className="text-xs text-muted-foreground">{t("dividerCustomShapeGalleryAuthRequired")}</p> : null}
          {selectError ? <p className="text-xs text-destructive">{selectError}</p> : null}
        </div>

        <UserImageGalleryDialog
          allowedTypeExtensions={DIVIDER_SHAPE_GALLERY_TYPES}
          onOpenChange={setGalleryOpen}
          onSelectImage={handleSelectImage}
          open={galleryOpen}
        />
      </div>
    </Field>
  );
};
