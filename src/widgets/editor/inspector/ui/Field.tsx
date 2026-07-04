import { cloneElement, isValidElement, type ReactElement, type ReactNode, useId } from "react";

import { Label } from "@/shared/ui";

type FieldProps = {
  children: ReactNode;
  label: string;
  /** Optional control aligned to the right of the label row (e.g. visibility). */
  labelEnd?: ReactNode;
};

type AriaNamedElementProps = {
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

/** True when the child already carries its own accessible name — don't override it. */
function hasAccessibleName(props: unknown): boolean {
  if (typeof props !== "object" || props === null) {
    return false;
  }

  const ariaLabel = Reflect.get(props, "aria-label") as unknown;
  const ariaLabelledBy = Reflect.get(props, "aria-labelledby") as unknown;

  return typeof ariaLabel === "string" || typeof ariaLabelledBy === "string";
}

/**
 * Labels a single inspector control. The visible Label gets an id and the control is
 * associated to it via `aria-labelledby`, so screen readers announce the field name instead
 * of "slider" / "edit blank" (WCAG 1.3.1 / 4.1.2). Prop-forwarding inputs (Input, number
 * fields, textarea) pick it up automatically; Slider/Select/ColorInput read it explicitly.
 */
export const Field = ({ label, children, labelEnd }: FieldProps) => {
  const labelId = useId();

  const labelledChild =
    isValidElement(children) && !hasAccessibleName(children.props)
      ? cloneElement(children as ReactElement<AriaNamedElementProps>, { "aria-labelledby": labelId })
      : children;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="min-w-0 flex-1 text-xs text-muted-foreground" id={labelId}>
          {label}
        </Label>
        {labelEnd}
      </div>
      {labelledChild}
    </div>
  );
};
