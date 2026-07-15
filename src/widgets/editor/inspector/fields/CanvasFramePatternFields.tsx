import {
  CANVAS_FRAME_PATTERN_FIELDS_BY_TYPE,
  type CanvasFramePattern,
  type CanvasFrameType,
} from "@/shared/lib/canvas-frame-type";

import { CanvasFramePatternFieldRow } from "./CanvasFramePatternFieldRow";

type CanvasFramePatternFieldsProps = {
  frameType: CanvasFrameType;
  pattern: CanvasFramePattern;
  onPatternChange: (patch: Partial<CanvasFramePattern>) => void;
  onBlur?: () => void;
};

export const CanvasFramePatternFields = ({
  frameType,
  onBlur,
  onPatternChange,
  pattern,
}: CanvasFramePatternFieldsProps) => {
  const fields = CANVAS_FRAME_PATTERN_FIELDS_BY_TYPE[frameType];

  if (fields.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      {fields.map((field) => (
        <CanvasFramePatternFieldRow
          field={field}
          frameType={frameType}
          key={field}
          onBlur={onBlur}
          onPatternChange={onPatternChange}
          pattern={pattern}
        />
      ))}
    </div>
  );
};
