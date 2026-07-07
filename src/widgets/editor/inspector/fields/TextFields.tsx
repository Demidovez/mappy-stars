import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Textarea } from "@/shared/ui";

import { Field } from "../ui/Field";

import { singleTypographyValues, TextTypographyFields } from "./TextTypographyFields";

import type { TextElement } from "@/entities/project";

type TextFieldsProps = {
  element: TextElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const TextFields = ({ element, onConfigChange }: TextFieldsProps) => {
  const handleBlur = useCallback(() => {
    trackUmamiEvent("text_layer_edit");
  }, []);

  const handlePatch = useCallback(
    (patch: Record<string, unknown>) => onConfigChange(element.id, patch),
    [onConfigChange, element.id],
  );

  const handleTextChange = useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => handlePatch({ text: event.target.value }),
    [handlePatch],
  );

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, element.config.fontWeight),
    [element.config.fontWeight],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Text">
        <Textarea onBlur={handleBlur} onChange={handleTextChange} rows={4} value={element.config.text} />
      </Field>

      <TextTypographyFields
        onBlur={handleBlur}
        onPatch={handlePatch}
        resolveRenderWeight={resolveRenderWeight}
        values={singleTypographyValues(element.config)}
      />
    </div>
  );
};
