"use client";

import { Loader2Icon, UploadIcon } from "lucide-react";
import { useCallback } from "react";

import { DIVIDER_BUILTIN_SHAPES, type DividerBuiltinShapeId } from "@/shared/lib/divider-shapes/catalog";
import { coerceDividerCustomShape, type DividerCustomShapeSource } from "@/shared/lib/divider-shapes/custom-shape";
import { DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON } from "@/shared/lib/export-credit-pricing";
import { applyTemplate } from "@/shared/lib/format-marketing-pricing";
import { useLocale } from "@/shared/lib/i18n";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { Field } from "../ui/Field";

import { DividerBuiltinShapeThumb } from "./DividerBuiltinShapeThumb";
import { useDividerCustomShapeUpload } from "./useDividerCustomShapeUpload";

import type { ApiUser } from "@/shared/api/types";

type DividerCustomShapePickerProps = {
  color: string;
  customShape: DividerCustomShapeSource;
  opacity: number;
  user: ApiUser | null;
  onCustomShapeChange: (customShape: DividerCustomShapeSource) => void;
  onBlur?: () => void;
};

export const DividerCustomShapePicker = ({
  color,
  customShape,
  onBlur,
  onCustomShapeChange,
  opacity,
  user,
}: DividerCustomShapePickerProps) => {
  const { t } = useLocale();
  const resolvedCustomShape = coerceDividerCustomShape(customShape);

  const { fileInputRef, handleOpenUpload, handleUploadChange, isUploading, uploadError } = useDividerCustomShapeUpload({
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

  const selectedBuiltinId = resolvedCustomShape.kind === "builtin" ? resolvedCustomShape.builtinId : null;
  const hasUserShape = resolvedCustomShape.kind === "user";

  return (
    <Field label={t("dividerCustomShape")}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2">
          {DIVIDER_BUILTIN_SHAPES.map((shape) => (
            <DividerBuiltinShapeThumb
              builtinId={shape.id}
              color={color}
              fileName={shape.fileName}
              isSelected={selectedBuiltinId === shape.id}
              key={shape.id}
              label={t(shape.labelKey)}
              onSelect={handleSelectBuiltin}
              opacity={opacity}
            />
          ))}
        </div>

        <PrimaryButton
          className="min-w-0! w-full"
          disabled={!user || isUploading}
          onClick={handleOpenUpload}
          type="button"
        >
          {isUploading ? (
            <Loader2Icon aria-hidden className="size-4 animate-spin" />
          ) : (
            <UploadIcon aria-hidden className="size-4" />
          )}
          <span>{t("dividerCustomShapeUpload")}</span>
        </PrimaryButton>

        {hasUserShape ? <p className="text-xs text-muted-foreground">{t("dividerCustomShapeUploadSelected")}</p> : null}

        <p className="text-xs text-muted-foreground">
          {applyTemplate(t("dividerCustomShapeExportNote"), {
            count: String(DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON),
          })}
        </p>

        {uploadError ? <p className="text-xs text-destructive">{uploadError}</p> : null}

        <input
          accept=".svg,image/svg+xml"
          className="sr-only"
          onChange={handleUploadChange}
          ref={fileInputRef}
          type="file"
        />
      </div>
    </Field>
  );
};
