"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { normalizeStarMapConfig } from "@/shared/api";
import { type CanvasFramePattern } from "@/shared/lib/canvas-frame-type";
import { STAR_MAP_CUSTOM_FRAME_EXPORT_ADDON } from "@/shared/lib/export-credit-pricing";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import {
  getStarMapCustomFrameParamDefs,
  resolveRenderableStarMapCustomFrame,
  type StarMapCustomFrameId,
  starMapCustomFramesForShape,
} from "@/shared/lib/star-map-frame/catalog";
import {
  coerceStarMapCustomFrameParams,
  type StarMapCustomFrameParamKey,
} from "@/shared/lib/star-map-frame/custom-frame-params";
import {
  coerceStarMapFrameConfig,
  coerceStarMapFrameType,
  starMapFrameTypeToCanvasFrameType,
} from "@/shared/lib/star-map-frame/frame-config";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { createDebouncedUmamiTrack } from "@/shared/lib/umami-debounce";
import { CmBackedPosterPxInput, ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { SelectField } from "../ui/SelectField";
import { StarMapFrameTypeIcon } from "../ui/stroke-style-icons/StarMapFrameTypeIcon";
import { useInspectorColorPickerSession } from "../ui/useInspectorColorPickerSession";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";
import { STAR_MAP_FRAME_TYPE_OPTIONS } from "../utils/star-map-frame-type-options";

import { CanvasFramePatternFields } from "./CanvasFramePatternFields";
import { StarMapCustomFrameParamSlider } from "./StarMapCustomFrameParamSlider";
import { StarMapCustomFramePicker } from "./StarMapCustomFramePicker";
import { StarMapFrameUnavailableDialog } from "./StarMapFrameUnavailableDialog";

import type { StarMapElement } from "@/entities/project";
import type { KeyboardEvent } from "react";

type StarMapShapeFrameFieldsProps = {
  element: StarMapElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

/** Map shape + map frame settings — rendered in the dedicated "Shape & frame" inspector card. */
export const StarMapShapeFrameFields = ({ element, onConfigChange }: StarMapShapeFrameFieldsProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const colorTrackRef = useRef(createDebouncedUmamiTrack());
  const c = normalizeStarMapConfig(element.config);

  const handleShapeChange = useCallback(
    (value: string) => {
      // Analytics: useEditorCommands debounces star_map_shape_change via onConfigChange
      onConfigChange(element.id, {
        shape: value,
      });
    },
    [onConfigChange, element.id],
  );

  // Memoized on element.config so the handlers' dependency arrays stay stable across renders
  // (`c` itself is rebuilt every render). Coercion is idempotent over normalized configs.
  const frame = useMemo(() => {
    const normalized = normalizeStarMapConfig(element.config);

    return coerceStarMapFrameConfig(normalized.frame, {
      fallbackColor: normalized.starColor,
      mapWidth: normalized.width,
    });
  }, [element.config]);

  const [frameUnavailableOpen, setFrameUnavailableOpen] = useState(false);
  const framePatternType = starMapFrameTypeToCanvasFrameType(frame.type);
  const frameIncompatible = frame.type === "custom" && resolveRenderableStarMapCustomFrame(frame, c.shape) === null;

  const handleFrameBlur = useCallback(() => {
    trackUmamiEvent("star_map_frame_edit");
  }, []);

  const handleFrameTypeChange = useCallback(
    (value: string) => {
      const nextType = coerceStarMapFrameType(value);
      const shape = normalizeStarMapConfig(element.config).shape;

      if (nextType === "custom" && starMapCustomFramesForShape(shape).length === 0) {
        // Veto: the controlled select keeps showing the previous type.
        trackUmamiEvent("star_map_frame_unavailable_dialog", { shape });
        setFrameUnavailableOpen(true);

        return;
      }

      trackUmamiEvent("star_map_frame_type_change", { type: nextType });
      onConfigChange(element.id, { frame: { ...frame, type: nextType } });
    },
    [element.config, element.id, frame, onConfigChange, setFrameUnavailableOpen],
  );

  const handleFrameCustomSelect = useCallback(
    (builtinId: StarMapCustomFrameId) => {
      trackUmamiEvent("star_map_frame_shape_select", { frameId: builtinId });
      onConfigChange(element.id, {
        frame: { ...frame, custom: { ...frame.custom, builtinId } },
      });
    },
    [element.id, frame, onConfigChange],
  );

  const customParamDefs = frame.type === "custom" ? getStarMapCustomFrameParamDefs(frame.custom.builtinId) : [];

  const handleCustomParamChange = useCallback(
    (key: StarMapCustomFrameParamKey, value: number) => {
      const params = coerceStarMapCustomFrameParams({ ...frame.custom.params, [key]: value });

      onConfigChange(element.id, {
        frame: { ...frame, custom: { ...frame.custom, params } },
      });
    },
    [element.id, frame, onConfigChange],
  );

  const handleFrameColorChange = useCallback(
    (next: string) => {
      // Frame color/opacity is not covered by useEditorCommands star-map patch tracking
      colorTrackRef.current.track("star_map_color_change", { field: "frameColor" });

      const parsed = dividerInspectorParseColorChange(next);

      onConfigChange(element.id, { frame: { ...frame, color: parsed.color, opacity: parsed.opacity } });
    },
    [element.id, frame, onConfigChange],
  );

  const handleFramePatternChange = useCallback(
    (patch: Partial<CanvasFramePattern>) => {
      onConfigChange(element.id, { frame: { ...frame, pattern: { ...frame.pattern, ...patch } } });
    },
    [element.id, frame, onConfigChange],
  );

  const handleFrameStrokeWidthPxChange = useCallback(
    (nextPx: number) => onConfigChange(element.id, { frame: { ...frame, strokeWidth: Math.max(1, nextPx) } }),
    [element.id, frame, onConfigChange],
  );

  const handleFrameStrokeWidthKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => frame.strokeWidth,
        applyPx: (nextPx) => onConfigChange(element.id, { frame: { ...frame, strokeWidth: Math.max(1, nextPx) } }),
        minPx: 1,
      }),
    [element.id, frame, onConfigChange],
  );

  // Offset anchors the frame's inner edge: 0 = flush outside the map, positive moves it away,
  // negative shifts it inward over the map.
  const handleFrameOffsetPxChange = useCallback(
    (nextPx: number) => onConfigChange(element.id, { frame: { ...frame, offset: nextPx } }),
    [element.id, frame, onConfigChange],
  );

  const handleFrameOffsetKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => frame.offset,
        applyPx: (nextPx) => onConfigChange(element.id, { frame: { ...frame, offset: nextPx } }),
      }),
    [element.id, frame, onConfigChange],
  );

  const frameOffsetField = (
    <Field label="Frame offset (cm)">
      <CmBackedPosterPxInput
        onKeyDown={handleFrameOffsetKeyDown}
        onPxChange={handleFrameOffsetPxChange}
        px={frame.offset}
      />
    </Field>
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Shape">
        <SelectField
          onChange={handleShapeChange}
          options={[
            { value: "circle", label: "Circle" },
            { value: "rect", label: "Rectangle" },
          ]}
          value={c.shape}
        />
      </Field>

      <Field label="Frame">
        <SelectField
          onBlur={handleFrameBlur}
          onChange={handleFrameTypeChange}
          options={STAR_MAP_FRAME_TYPE_OPTIONS.map((option) => ({
            creditAddon: option.value === "custom" ? STAR_MAP_CUSTOM_FRAME_EXPORT_ADDON : undefined,
            icon: <StarMapFrameTypeIcon type={option.value} />,
            label: option.labelKey,
            value: option.value,
          }))}
          value={frame.type}
        />
      </Field>

      {frame.type === "custom" ? (
        <StarMapCustomFramePicker
          onBlur={handleFrameBlur}
          onSelect={handleFrameCustomSelect}
          selectedBuiltinId={frame.custom.builtinId}
          shape={c.shape}
        />
      ) : null}

      {frameIncompatible ? (
        <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs leading-snug text-amber-600 dark:text-amber-400">
          This custom frame doesn&apos;t support {c.shape === "rect" ? "rectangular" : "circular"}
          {" maps, so it's hidden. Pick another frame or switch the map shape back."}
        </p>
      ) : null}

      {framePatternType ? (
        <CanvasFramePatternFields
          frameType={framePatternType}
          onBlur={handleFrameBlur}
          onPatternChange={handleFramePatternChange}
          pattern={frame.pattern}
        />
      ) : null}

      {frame.type !== "none" ? (
        <Field label="Frame color">
          <ColorInput
            {...colorPickerSessionProps}
            onBlur={handleFrameBlur}
            onChange={handleFrameColorChange}
            value={dividerInspectorColorValue(frame.color, frame.opacity)}
          />
        </Field>
      ) : null}

      {framePatternType ? (
        <div className="grid grid-cols-2 gap-4">
          <Field label="Frame width (cm)">
            <CmBackedPosterPxInput
              onKeyDown={handleFrameStrokeWidthKeyDown}
              onPxChange={handleFrameStrokeWidthPxChange}
              px={frame.strokeWidth}
            />
          </Field>

          {frameOffsetField}
        </div>
      ) : frame.type === "custom" ? (
        frameOffsetField
      ) : null}

      {customParamDefs.map((def) => (
        <StarMapCustomFrameParamSlider
          def={def}
          key={def.key}
          onBlur={handleFrameBlur}
          onChange={handleCustomParamChange}
          value={frame.custom.params[def.key]}
        />
      ))}

      <StarMapFrameUnavailableDialog
        onOpenChange={setFrameUnavailableOpen}
        open={frameUnavailableOpen}
        shape={c.shape}
      />
    </div>
  );
};
