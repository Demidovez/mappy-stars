"use client";

import { type CoordinateInputFormat } from "@/shared/lib/coordinate-input-format";
import { Field } from "@/widgets/editor/inspector/ui/Field";

import { DecimalAxisInput } from "./DecimalAxisInput";
import { StructuredAxisFields } from "./StructuredAxisFields";

type CoordinateFieldsProps = {
  coordinateInputFormat: CoordinateInputFormat;
  lat: null | number;
  lon: null | number;
  onLatChange: (lat: number) => void;
  onLonChange: (lon: number) => void;
  onBlur?: () => void;
};

export const CoordinateFields = ({
  coordinateInputFormat,
  lat,
  lon,
  onBlur,
  onLatChange,
  onLonChange,
}: CoordinateFieldsProps) => {
  const latMixed = lat === null;
  const lonMixed = lon === null;

  if (coordinateInputFormat === "decimal") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <Field label="Latitude">
          <DecimalAxisInput axis="lat" mixed={latMixed} onBlur={onBlur} onChange={onLatChange} value={lat} />
        </Field>
        <Field label="Longitude">
          <DecimalAxisInput axis="lon" mixed={lonMixed} onBlur={onBlur} onChange={onLonChange} value={lon} />
        </Field>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Field label="Latitude">
        <StructuredAxisFields
          axis="lat"
          format={coordinateInputFormat}
          mixed={latMixed}
          onBlur={onBlur}
          onChange={onLatChange}
          value={lat}
        />
      </Field>
      <Field label="Longitude">
        <StructuredAxisFields
          axis="lon"
          format={coordinateInputFormat}
          mixed={lonMixed}
          onBlur={onBlur}
          onChange={onLonChange}
          value={lon}
        />
      </Field>
    </div>
  );
};
