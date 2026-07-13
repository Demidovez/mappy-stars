"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import {
  clampAxisValue,
  componentsToDecimal,
  type CoordinateAxis,
  type CoordinateComponents,
  type CoordinateInputFormat,
  decimalToComponents,
  formatDecimalCoordinateInput,
  hemisphereOptions,
  parseDecimalCoordinateInput,
} from "@/shared/lib/coordinate-input-format";
import { Input } from "@/shared/ui";
import { Field } from "@/widgets/editor/inspector/ui/Field";
import { SelectField } from "@/widgets/editor/inspector/ui/SelectField";

type CoordinateFieldsProps = {
  coordinateInputFormat: CoordinateInputFormat;
  lat: null | number;
  lon: null | number;
  onLatChange: (lat: number) => void;
  onLonChange: (lon: number) => void;
  onBlur?: () => void;
};

type AxisStructuredFieldsProps = {
  axis: CoordinateAxis;
  format: Exclude<CoordinateInputFormat, "decimal">;
  mixed: boolean;
  value: null | number;
  onChange: (value: number) => void;
  onBlur?: () => void;
};

type DecimalAxisInputProps = {
  axis: CoordinateAxis;
  mixed: boolean;
  value: null | number;
  onChange: (value: number) => void;
  onBlur?: () => void;
};

const structuredCoordinateInputClassName = "w-full min-w-0 px-2 text-center tabular-nums";

function formatStructuredComponentPart(value: number | undefined, mixed: boolean): string {
  if (mixed || value === undefined) {
    return "";
  }

  return String(value);
}

function parseStructuredComponentPart(raw: string): null | number {
  const trimmed = raw.trim();

  if (!trimmed) {
    return null;
  }

  const value = Number(trimmed.replace(",", "."));

  return Number.isFinite(value) ? value : null;
}

const DecimalAxisInput = ({ axis, mixed, onBlur, onChange, value }: DecimalAxisInputProps) => {
  const formattedValue = value === null ? "" : formatDecimalCoordinateInput(value);
  const [text, setText] = useState(formattedValue);
  const [isFocused, setIsFocused] = useState(false);
  const displayText = isFocused ? text : formattedValue;

  const commitValue = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();

      if (!trimmed) {
        setText(formattedValue);

        return;
      }

      const parsed = parseDecimalCoordinateInput(trimmed);

      if (parsed === null) {
        setText(formattedValue);

        return;
      }

      const clamped = clampAxisValue(parsed, axis);

      if (clamped === null) {
        setText(formattedValue);

        return;
      }

      onChange(clamped);
      setText(formatDecimalCoordinateInput(clamped));
    },
    [axis, formattedValue, onChange],
  );

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    commitValue(text);
    onBlur?.();
  }, [commitValue, onBlur, text]);

  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setText(event.target.value);
  }, []);

  const handleFocus = useCallback(() => {
    setText(formattedValue);
    setIsFocused(true);
  }, [formattedValue]);

  return (
    <Input
      autoComplete="off"
      inputMode="decimal"
      onBlur={handleBlur}
      onChange={handleChange}
      onFocus={handleFocus}
      placeholder={mixed ? "Various" : axis === "lat" ? "55.7558" : "37.6173"}
      spellCheck={false}
      type="text"
      value={displayText}
    />
  );
};

const StructuredAxisFields = ({ axis, format, mixed, onBlur, onChange, value }: AxisStructuredFieldsProps) => {
  const components = useMemo(() => {
    if (value !== null) {
      return decimalToComponents(value, axis);
    }

    if (mixed) {
      return null;
    }

    return decimalToComponents(0, axis);
  }, [axis, mixed, value]);

  const resolvedComponents =
    components ??
    ({
      degrees: 0,
      minutes: 0,
      seconds: 0,
      hemisphere: axis === "lat" ? "N" : "E",
    } satisfies CoordinateComponents);

  const degreesDisplay = formatStructuredComponentPart(components?.degrees, mixed);
  const minutesDisplay = formatStructuredComponentPart(components?.minutes, mixed);
  const secondsDisplay = formatStructuredComponentPart(components?.seconds, mixed);
  const [degreesDraft, setDegreesDraft] = useState(degreesDisplay);
  const [minutesDraft, setMinutesDraft] = useState(minutesDisplay);
  const [secondsDraft, setSecondsDraft] = useState(secondsDisplay);
  const [focusedField, setFocusedField] = useState<"degrees" | "minutes" | "seconds" | null>(null);
  const focusedFieldRef = useRef<"degrees" | "minutes" | "seconds" | null>(null);
  const degreesValue = focusedField === "degrees" ? degreesDraft : degreesDisplay;
  const minutesValue = focusedField === "minutes" ? minutesDraft : minutesDisplay;
  const secondsValue = focusedField === "seconds" ? secondsDraft : secondsDisplay;

  const handleFieldFocus = useCallback((field: "degrees" | "minutes" | "seconds") => {
    focusedFieldRef.current = field;
    setFocusedField(field);
  }, []);

  const applyComponents = useCallback(
    (next: CoordinateComponents) => {
      const decimal = componentsToDecimal(next, axis);

      if (decimal !== null) {
        onChange(decimal);
      }
    },
    [axis, onChange],
  );

  const commitStructuredFields = useCallback(
    (draft: { degrees: string; minutes: string; seconds: string }) => {
      const degrees = parseStructuredComponentPart(draft.degrees);
      const minutes = parseStructuredComponentPart(draft.minutes);

      if (degrees === null || minutes === null) {
        setDegreesDraft(degreesDisplay);
        setMinutesDraft(minutesDisplay);
        setSecondsDraft(secondsDisplay);

        return;
      }

      if (format === "dms") {
        const seconds = parseStructuredComponentPart(draft.seconds);

        if (seconds === null) {
          setDegreesDraft(degreesDisplay);
          setMinutesDraft(minutesDisplay);
          setSecondsDraft(secondsDisplay);

          return;
        }

        applyComponents({
          degrees,
          minutes,
          seconds,
          hemisphere: resolvedComponents.hemisphere,
        });

        return;
      }

      applyComponents({
        degrees,
        minutes,
        seconds: 0,
        hemisphere: resolvedComponents.hemisphere,
      });
    },
    [applyComponents, degreesDisplay, format, minutesDisplay, resolvedComponents.hemisphere, secondsDisplay],
  );

  const handleFieldBlur = useCallback(
    (field: "degrees" | "minutes" | "seconds") => {
      commitStructuredFields({
        degrees: field === "degrees" ? degreesDraft : degreesValue,
        minutes: field === "minutes" ? minutesDraft : minutesValue,
        seconds: field === "seconds" ? secondsDraft : secondsValue,
      });

      queueMicrotask(() => {
        if (focusedFieldRef.current !== field) {
          return;
        }

        focusedFieldRef.current = null;
        setFocusedField(null);
      });

      onBlur?.();
    },
    [
      commitStructuredFields,
      degreesDraft,
      degreesValue,
      minutesDraft,
      minutesValue,
      onBlur,
      secondsDraft,
      secondsValue,
    ],
  );

  const handleHemisphereChange = useCallback(
    (hemisphere: string) => {
      applyComponents({ ...resolvedComponents, hemisphere: hemisphere as CoordinateComponents["hemisphere"] });
    },
    [applyComponents, resolvedComponents],
  );

  const handleDegreesChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setDegreesDraft(event.target.value);
  }, []);

  const handleDegreesFocus = useCallback(() => {
    setDegreesDraft(degreesDisplay);
    handleFieldFocus("degrees");
  }, [degreesDisplay, handleFieldFocus]);

  const handleDegreesBlur = useCallback(() => {
    handleFieldBlur("degrees");
  }, [handleFieldBlur]);

  const handleMinutesChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setMinutesDraft(event.target.value);
  }, []);

  const handleMinutesFocus = useCallback(() => {
    setMinutesDraft(minutesDisplay);
    handleFieldFocus("minutes");
  }, [handleFieldFocus, minutesDisplay]);

  const handleMinutesBlur = useCallback(() => {
    handleFieldBlur("minutes");
  }, [handleFieldBlur]);

  const handleSecondsChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setSecondsDraft(event.target.value);
  }, []);

  const handleSecondsFocus = useCallback(() => {
    setSecondsDraft(secondsDisplay);
    handleFieldFocus("seconds");
  }, [handleFieldFocus, secondsDisplay]);

  const handleSecondsBlur = useCallback(() => {
    handleFieldBlur("seconds");
  }, [handleFieldBlur]);

  const placeholder = mixed ? "—" : undefined;

  const gridClassName =
    format === "dms"
      ? "grid w-full grid-cols-[minmax(3.25rem,1fr)_auto_minmax(3.25rem,1fr)_auto_minmax(3.25rem,1fr)_auto_3.25rem] items-center gap-1"
      : "grid w-full grid-cols-[minmax(3.25rem,1fr)_auto_minmax(3.25rem,1fr)_auto_3.25rem] items-center gap-1";

  return (
    <div className={gridClassName}>
      <Input
        autoComplete="off"
        className={structuredCoordinateInputClassName}
        inputMode="numeric"
        onBlur={handleDegreesBlur}
        onChange={handleDegreesChange}
        onFocus={handleDegreesFocus}
        placeholder={placeholder}
        spellCheck={false}
        type="text"
        value={degreesValue}
      />
      <span className="shrink-0 text-xs text-muted-foreground">°</span>

      <Input
        autoComplete="off"
        className={structuredCoordinateInputClassName}
        inputMode="decimal"
        onBlur={handleMinutesBlur}
        onChange={handleMinutesChange}
        onFocus={handleMinutesFocus}
        placeholder={placeholder}
        spellCheck={false}
        type="text"
        value={minutesValue}
      />
      <span className="shrink-0 text-xs text-muted-foreground">′</span>

      {format === "dms" ? (
        <>
          <Input
            autoComplete="off"
            className={structuredCoordinateInputClassName}
            inputMode="decimal"
            onBlur={handleSecondsBlur}
            onChange={handleSecondsChange}
            onFocus={handleSecondsFocus}
            placeholder={placeholder}
            spellCheck={false}
            type="text"
            value={secondsValue}
          />
          <span className="shrink-0 text-xs text-muted-foreground">″</span>
        </>
      ) : null}

      <SelectField
        onChange={handleHemisphereChange}
        options={hemisphereOptions(axis)}
        value={resolvedComponents.hemisphere}
      />
    </div>
  );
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
