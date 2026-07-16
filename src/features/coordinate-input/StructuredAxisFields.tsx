"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import {
  componentsToDecimal,
  type CoordinateAxis,
  type CoordinateComponents,
  type CoordinateInputFormat,
  decimalToComponents,
  hemisphereOptions,
} from "@/shared/lib/coordinate-input-format";
import { Input } from "@/shared/ui";
import { SelectField } from "@/widgets/editor/inspector/ui/SelectField";

import {
  formatStructuredComponentPart,
  parseStructuredComponentPart,
  structuredCoordinateInputClassName,
} from "./coordinate-fields-helpers";

type AxisStructuredFieldsProps = {
  axis: CoordinateAxis;
  format: Exclude<CoordinateInputFormat, "decimal">;
  mixed: boolean;
  value: null | number;
  onChange: (value: number) => void;
  onBlur?: () => void;
};

export const StructuredAxisFields = ({ axis, format, mixed, onBlur, onChange, value }: AxisStructuredFieldsProps) => {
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
  // Whether the user typed into any part since focusing. Without this, a plain
  // focus→blur would recompose the decimal from the *displayed* (rounded) components
  // and commit it — silently shifting the coordinate (DM drops arc-seconds, so
  // 55.7558 → 55.75) and triggering a dirty/history/autosave/star-map jump with no edit.
  const editedRef = useRef(false);
  const degreesValue = focusedField === "degrees" ? degreesDraft : degreesDisplay;
  const minutesValue = focusedField === "minutes" ? minutesDraft : minutesDisplay;
  const secondsValue = focusedField === "seconds" ? secondsDraft : secondsDisplay;

  const handleFieldFocus = useCallback((field: "degrees" | "minutes" | "seconds") => {
    focusedFieldRef.current = field;
    editedRef.current = false;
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
      // Only recompose+commit when the user actually edited a part; a bare
      // focus→blur must leave the stored coordinate untouched.
      if (editedRef.current) {
        commitStructuredFields({
          degrees: field === "degrees" ? degreesDraft : degreesValue,
          minutes: field === "minutes" ? minutesDraft : minutesValue,
          seconds: field === "seconds" ? secondsDraft : secondsValue,
        });
      }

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
    editedRef.current = true;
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
    editedRef.current = true;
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
    editedRef.current = true;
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
