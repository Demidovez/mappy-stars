import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { SelectField } from "../ui/SelectField";

import { singleTypographyValues, TextTypographyFields } from "./TextTypographyFields";

import type { DateElement } from "@/entities/project";

type DateFieldsProps = {
  element: DateElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DateFields = ({ element, onConfigChange }: DateFieldsProps) => {
  const handleBlur = useCallback(() => {
    trackUmamiEvent("date_layer_edit");
  }, []);

  const handlePatch = useCallback(
    (patch: Record<string, unknown>) => onConfigChange(element.id, patch),
    [onConfigChange, element.id],
  );

  const handleDateChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => handlePatch({ date: event.target.value }),
    [handlePatch],
  );

  const handleFormatChange = useCallback((value: string) => handlePatch({ format: value }), [handlePatch]);

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, element.config.fontWeight),
    [element.config.fontWeight],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Date">
        <ShadcnInput onBlur={handleBlur} onChange={handleDateChange} type="date" value={element.config.date} />
      </Field>

      <Field label="Date format">
        <SelectField
          onChange={handleFormatChange}
          options={[
            { value: "long", label: "Long" },
            { value: "short", label: "Short" },
            { value: "numeric", label: "Numeric" },
          ]}
          value={element.config.format}
        />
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
