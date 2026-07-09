"use client";

import { useCallback } from "react";

import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { type FrameBuiltinShapeId, isFrameBuiltinShapeId } from "@/shared/lib/frame-nine-slice/catalog";
import { coerceFrameNineSliceSource, type FrameNineSliceSource } from "@/shared/lib/frame-nine-slice/source";
import { compactPrimaryButtonClass, PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { Field } from "../ui/Field";
import { UserImageInspectorNameBar } from "../user-image/UserImageInspectorNameBar";
import { UserImageInspectorSwatch } from "../user-image/UserImageInspectorSwatch";

import { CanvasFrameBuiltinShapeSelect } from "./CanvasFrameBuiltinShapeSelect";
import { useCanvasFrameNineSliceGallery } from "./useCanvasFrameNineSliceGallery";

import type { ApiUser } from "@/shared/api/types";

const CANVAS_FRAME_SHAPE_GALLERY_TYPES = ["svg"] as const;

type CanvasFrameNineSlicePickerProps = {
  nineSlice: FrameNineSliceSource;
  user: ApiUser | null;
  onNineSliceChange: (nineSlice: FrameNineSliceSource) => void;
  onBlur?: () => void;
};

export const CanvasFrameNineSlicePicker = ({
  nineSlice,
  onBlur,
  onNineSliceChange,
  user,
}: CanvasFrameNineSlicePickerProps) => {
  const resolvedNineSlice = coerceFrameNineSliceSource(nineSlice);
  const canFetch = Boolean(user);

  const {
    galleryOpen,
    handleOpenGallery,
    handleRemoveUserShape,
    handleSelectImage,
    isSelecting,
    selectError,
    setGalleryOpen,
  } = useCanvasFrameNineSliceGallery({
    onBlur,
    onNineSliceChange,
    user,
  });

  const handleSelectBuiltin = useCallback(
    (builtinId: FrameBuiltinShapeId) => {
      onNineSliceChange({ kind: "builtin", builtinId });
      onBlur?.();
    },
    [onBlur, onNineSliceChange],
  );

  const selectedBuiltinId =
    resolvedNineSlice.kind === "builtin" && isFrameBuiltinShapeId(resolvedNineSlice.builtinId)
      ? resolvedNineSlice.builtinId
      : null;

  const hasUserShape = resolvedNineSlice.kind === "user";
  const userImageId = hasUserShape ? resolvedNineSlice.userImageId : null;

  return (
    <Field label="Shape">
      <div className="flex flex-col gap-3 pb-2">
        <CanvasFrameBuiltinShapeSelect
          hasUserShape={hasUserShape}
          onBlur={onBlur}
          onSelect={handleSelectBuiltin}
          selectedBuiltinId={selectedBuiltinId}
        />

        <div aria-hidden className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          <span>or</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <UserImageInspectorSwatch
              canFetch={canFetch}
              onOpenGallery={handleOpenGallery}
              openGalleryAriaLabel="Open gallery to choose a canvas frame shape"
              userImageId={userImageId}
            />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {!hasUserShape ? (
                <PrimaryButton
                  className={compactPrimaryButtonClass}
                  disabled={isSelecting}
                  loading={isSelecting}
                  onClick={handleOpenGallery}
                  type="button"
                >
                  Choose from gallery
                </PrimaryButton>
              ) : null}
              {hasUserShape && userImageId ? (
                <UserImageInspectorNameBar
                  canFetch={canFetch}
                  fallbackNameKey="SVG frame"
                  imageId={userImageId}
                  loadingLabelKey="Loading..."
                  onRemove={handleRemoveUserShape}
                  removeAriaKey="Remove custom frame"
                />
              ) : null}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Upload a square SVG with ornament along the edges and a transparent center.
          </p>
          {selectError ? <p className="text-xs text-destructive">{selectError}</p> : null}
        </div>

        <UserImageGalleryDialog
          allowedTypeExtensions={CANVAS_FRAME_SHAPE_GALLERY_TYPES}
          onOpenChange={setGalleryOpen}
          onSelectImage={handleSelectImage}
          open={galleryOpen}
        />
      </div>
    </Field>
  );
};
