import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";

import { singleTypographyValues, TextTypographyFields } from "./TextTypographyFields";

import type { CoordinatesElement } from "@/entities/project";

type CoordinatesFieldsProps = {
  element: CoordinatesElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const CoordinatesFields = ({ element, onConfigChange }: CoordinatesFieldsProps) => {
  const handleBlur = useCallback(() => {
    trackUmamiEvent("coordinates_layer_edit");
  }, []);

  const handlePatch = useCallback(
    (patch: Record<string, unknown>) => onConfigChange(element.id, patch),
    [onConfigChange, element.id],
  );

  const handleLatChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => handlePatch({ lat: Number(event.target.value) }),
    [handlePatch],
  );

  const handleLonChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => handlePatch({ lon: Number(event.target.value) }),
    [handlePatch],
  );

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, element.config.fontWeight),
    [element.config.fontWeight],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Latitude">
        <ShadcnInput
          onBlur={handleBlur}
          onChange={handleLatChange}
          step="any"
          type="number"
          value={element.config.lat}
        />
      </Field>

      <Field label="Longitude">
        <ShadcnInput
          onBlur={handleBlur}
          onChange={handleLonChange}
          step="any"
          type="number"
          value={element.config.lon}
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
